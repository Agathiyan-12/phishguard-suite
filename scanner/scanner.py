import joblib
import sys
import os

def scan_email(email_text):
    # Load model and vectorizer
    if not os.path.exists('phishing_model.pkl') or not os.path.exists('vectorizer.pkl'):
        print("Error: Model or vectorizer not found. Please run train_model.py first.")
        return

    model = joblib.load('phishing_model.pkl')
    vectorizer = joblib.load('vectorizer.pkl')

    # Preprocess and predict
    vec = vectorizer.transform([email_text])
    prediction = model.predict(vec)[0]
    probability = model.predict_proba(vec)[0][1]

    result = "PHISHING" if prediction == 1 else "LEGITIMATE"
    print(f"\n--- Scan Results ---")
    print(f"Status: {result}")
    print(f"Phishing Probability: {probability:.2%}")
    print(f"--------------------\n")

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python scanner.py \"Email text here\"")
    else:
        scan_email(sys.argv[1])
