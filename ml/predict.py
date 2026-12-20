"""Load trained models and predict page and field for input text chunks.

Usage:
  python ml/predict.py --text "John Doe - Software Engineer ..."
  python ml/predict.py --file portfolio_1/assests/docs/Resume.pdf
  python ml/predict.py --file resume_text.txt

Outputs JSON with predictions.
"""
import argparse
import json
from pathlib import Path
import joblib

MODEL_DIR = Path(__file__).parent / 'models'


def extract_pdf_text(pdf_path):
    """Extract text from PDF using PyPDF2 if available."""
    try:
        import PyPDF2
        with open(pdf_path, 'rb') as f:
            reader = PyPDF2.PdfReader(f)
            text = ''
            for page in reader.pages:
                text += page.extract_text() + '\n'
            return text
    except ImportError:
        print('Warning: PyPDF2 not installed. Install with: pip install PyPDF2')
        return ''
    except Exception as e:
        print(f'Error extracting PDF: {e}')
        return ''


def load_models():
    if not (MODEL_DIR / 'page_classifier.joblib').exists():
        raise FileNotFoundError(f'Models not found in {MODEL_DIR}. Run: python ml/train_models.py')
    page = joblib.load(MODEL_DIR / 'page_classifier.joblib')
    field = joblib.load(MODEL_DIR / 'field_classifier.joblib')
    return page, field


def chunk_text(text):
    # naive split by line and sentence punctuation
    import re
    parts = [p.strip() for p in re.split(r'[\n\r]+|[\.\;\|\-]{1,2}', text) if p.strip()]
    return parts


def main():
    p = argparse.ArgumentParser()
    p.add_argument('--text', type=str, help='Text to classify')
    p.add_argument('--file', type=str, help='File with extracted resume text or PDF file')
    args = p.parse_args()

    if not args.text and not args.file:
        p.print_usage(); return

    if args.file:
        file_path = Path(args.file)
        # try relative to current dir first, then relative to workspace root
        if not file_path.exists():
            alt_path = Path('.') / args.file
            if alt_path.exists():
                file_path = alt_path
        
        if not file_path.exists():
            raise FileNotFoundError(f'File not found: {args.file}\nTry: portfolio_1/assests/docs/Resume.pdf')
        
        if file_path.suffix.lower() == '.pdf':
            print(f'Extracting text from PDF: {file_path}')
            text = extract_pdf_text(file_path)
            if not text:
                raise ValueError('Could not extract text from PDF. Install PyPDF2: pip install PyPDF2')
        else:
            text = file_path.read_text(encoding='utf-8')
    else:
        text = args.text

    page_model, field_model = load_models()
    chunks = chunk_text(text)
    if not chunks:
        print('No text to classify')
        return
    
    results = []
    for c in chunks:
        page = page_model.predict([c])[0]
        field = field_model.predict([c])[0]
        prob_page = max(page_model.predict_proba([c])[0]) if hasattr(page_model, 'predict_proba') else None
        prob_field = max(field_model.predict_proba([c])[0]) if hasattr(field_model, 'predict_proba') else None
        results.append({
            'text': c[:100],  # truncate for display
            'page': page,
            'page_conf': float(prob_page) if prob_page is not None else None,
            'field': field,
            'field_conf': float(prob_field) if prob_field is not None else None
        })

    print(json.dumps(results, indent=2))


if __name__ == '__main__':
    try:
        main()
    except Exception as e:
        print(f'Error: {e}')
        import sys; sys.exit(1)
