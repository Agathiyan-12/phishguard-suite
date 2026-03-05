import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import classification_report, accuracy_score
import joblib
import os

# For demonstration, we'll create a small mock dataset.
# In a real scenario, you'd load a large CSV from Kaggle or UC Irvine.
data = {
    'text': [
        "Your account has been compromised. Click here to reset your password immediately!",
        "Double your money in just 24 hours! Safe and secure investment.",
        "Hey, are we still meeting for lunch today at 12?",
        "URGENT: Your package delivery failed. Verify your address at this link.",
        "The project report is attached. Let me know if you have any questions.",
        "Congratulations! You've won a $1000 Amazon gift card. Claim now!",
        "Please review the updated company policy in the employee handbook.",
        "Suspicious login attempt detected on your Netflix account. Log in to verify.",
        "Hi Mom, I'll be home late tonight. Don't wait up.",
        "Verify your bank details to avoid account suspension."
    ],
    'label': [1, 1, 0, 1, 0, 1, 0, 1, 0, 1] # 1: Phishing, 0: Ham (Legitimate)
}

df = pd.DataFrame(data)

def train():
    print("Training phishing detection model...")
    X_train, X_test, y_train, y_test = train_test_split(df['text'], df['label'], test_size=0.2, random_state=42)

    vectorizer = TfidfVectorizer(stop_words='english')
    X_train_vec = vectorizer.fit_transform(X_train)
    X_test_vec = vectorizer.transform(X_test)

    model = RandomForestClassifier(n_estimators=100, random_state=42)
    model.fit(X_train_vec, y_train)

    y_pred = model.predict(X_test_vec)
    print(f"Accuracy: {accuracy_score(y_test, y_pred)}")
    print(classification_report(y_test, y_pred))

    # Save the model and vectorizer
    joblib.dump(model, 'phishing_model.pkl')
    joblib.dump(vectorizer, 'vectorizer.pkl')
    print("Model and vectorizer saved.")

if __name__ == "__main__":
    train()
