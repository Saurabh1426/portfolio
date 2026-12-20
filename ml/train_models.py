"""Train two lightweight ML models for resume parsing.

1) chunk -> page-type classifier (about, projects, contact, experience, education)
2) chunk -> field-type classifier (fullName, title, email, phone, skills, experience, education, summary)

This script generates a small synthetic dataset (templates + perturbations),
trains TF-IDF + LogisticRegression pipelines, and saves models to disk.

Run:
  python train_models.py

Models and vectorizer saved to --output-dir (default ./models)
"""
from pathlib import Path
import json
import random
import joblib
import numpy as np
import pandas as pd

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report


OUT_DIR = Path(__file__).parent / 'models'
OUT_DIR.mkdir(parents=True, exist_ok=True)


def synthetic_samples():
    # Simple templates for each page / field type
    pages = {
        'about': [
            'Software developer with experience building web applications and UI/UX.',
            'Passionate about frontend and user interfaces, building accessible websites.',
            'Experienced in React, JavaScript, CSS and design systems.'
        ],
        'projects': [
            'Project: E-commerce site using React and Node. Responsibilities: frontend, API integration.',
            'Open-source library for image optimization. Implemented algorithm and tests.',
            'Personal portfolio website, responsive design and animations.'
        ],
        'contact': [
            'Email: person@example.com',
            'Phone: +1 555 123 4567',
            'LinkedIn: linkedin.com/in/username'
        ],
        'experience': [
            'Senior Engineer at Acme Corp (2019 - Present) - Worked on backend services.',
            'Frontend Developer at Beta LLC (2017 - 2019). Built dashboards and components.'
        ],
        'education': [
            'B.Sc. in Computer Science, University of Somewhere (2013 - 2017)',
            'MSc in Software Engineering, Institute of Technology'
        ]
    }

    fields = {
        'fullName': ['John Doe', 'Sally Smith', 'Raj Kumar'],
        'title': ['Software Engineer', 'Frontend Developer', 'Full-stack Engineer'],
        'email': ['john.doe@example.com', 'sally@example.org'],
        'phone': ['+1 555 123 4567', '+91 98765 43210'],
        'skills': ['JavaScript, React, Node, CSS', 'Python, SQL, Flask, Docker'],
        'experience': ['Senior Engineer at Acme Corp (2019 - Present)', 'Developer at Startup (2018 - 2020)'],
        'education': ['BSc Computer Science - University X', 'MSc - University Y'],
        'summary': ['Passionate developer focusing on modern web apps and performance.']
    }

    X = []
    y_page = []
    y_field = []

    # create mixed samples
    for k, samples in pages.items():
        for s in samples:
            # add page-labeled chunks
            X.append(s)
            y_page.append(k)
            # map some to fields heuristically
            if 'Email' in s or '@' in s:
                y_field.append('email')
            elif 'Phone' in s or '+' in s:
                y_field.append('phone')
            else:
                y_field.append('summary')

    for f, samples in fields.items():
        for s in samples:
            X.append(s)
            # assign page: contact for contact-like fields, about for summary/title
            if f in ('email', 'phone'):
                y_page.append('contact')
            elif f in ('experience',):
                y_page.append('experience')
            elif f in ('education',):
                y_page.append('education')
            elif f in ('projects',):
                y_page.append('projects')
            else:
                y_page.append('about')
            y_field.append(f)

    # small augmentation: shuffle word order, add tiny noise
    def augment(t):
        if random.random() < 0.25:
            parts = t.split(',')
            random.shuffle(parts)
            return ','.join(parts)
        return t

    X = [augment(x) for x in X]
    return X, y_page, y_field


def train_and_save():
    X, y_page, y_field = synthetic_samples()
    # split
    X_train, X_test, yp_train, yp_test, yf_train, yf_test = train_test_split(
        X, y_page, y_field, test_size=0.2, random_state=42)

    # page classifier pipeline
    page_pipe = Pipeline([
        ('tfidf', TfidfVectorizer(ngram_range=(1,2), max_features=4000)),
        ('clf', LogisticRegression(max_iter=400))
    ])
    page_pipe.fit(X_train, yp_train)
    yp_pred = page_pipe.predict(X_test)
    print('Page classifier report:')
    print(classification_report(yp_test, yp_pred))

    # field classifier pipeline
    field_pipe = Pipeline([
        ('tfidf', TfidfVectorizer(ngram_range=(1,2), max_features=4000)),
        ('clf', LogisticRegression(max_iter=400))
    ])
    field_pipe.fit(X_train, yf_train)
    yf_pred = field_pipe.predict(X_test)
    print('Field classifier report:')
    print(classification_report(yf_test, yf_pred))

    # save
    joblib.dump(page_pipe, OUT_DIR / 'page_classifier.joblib')
    joblib.dump(field_pipe, OUT_DIR / 'field_classifier.joblib')
    print('Models saved to', OUT_DIR)


if __name__ == '__main__':
    train_and_save()
