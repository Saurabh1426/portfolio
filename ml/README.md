ML resume parsing — quickstart

Files added:
- `train_models.py` — generates synthetic samples, trains two classifiers (page, field), saves models to `ml/models/`.
- `predict.py` — loads models and classifies input text into page and field labels.
- `requirements.txt` — Python deps.

Quick start (requires Python 3.9+):

1. Create a virtualenv and install:

```bash
python -m venv .venv
source .venv/bin/activate   # or .venv\Scripts\activate on Windows
pip install -r ml/requirements.txt
```

2. Train models (saves to `ml/models`):

```bash
python ml/train_models.py
```

3. Predict on extracted resume text (use `assests/js/resume-loader.js` in browser to extract, or convert PDF to text):

```bash
python ml/predict.py --file resume_text.txt
```

Notes:
- This is a small, local, example pipeline intended to bootstrap model development. For production-quality parsing you should collect labeled examples from your resumes and retrain models with real data.
- The `resume-nlp.js` client heuristics are useful as a lightweight baseline; use them to generate weak labels for bootstrapping ML training data.
