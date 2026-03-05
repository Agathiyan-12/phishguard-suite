import joblib

# Load trained model and vectorizer
model = joblib.load("spam_model.pkl")
vectorizer = joblib.load("vectorizer.pkl")


def classify_message(text):

    # Convert text into vector
    vec = vectorizer.transform([text])

    # Predict spam or safe
    prediction = model.predict(vec)[0]

    text_lower = text.lower()

    # If model predicts safe
    if prediction == 0:
        return {
            "risk": "SAFE",
            "type": "Safe",
            "explanation": "No phishing indicators detected"
        }

    # -----------------------------
    # Keyword lists for threat type
    # -----------------------------

    credential_words = [
        "password",
        "login",
        "sign in",
        "signin",
        "otp",
        "verification code",
        "verify",
        "confirm password",
        "reset password",
        "username",
        "authenticate"
    ]

    bank_words = [
        "bank",
        "ifsc",
        "atm",
        "debit card",
        "credit card",
        "net banking",
        "upi",
        "transaction",
        "banking",
        "balance",
        "account number"
    ]

    link_words = [
        "http",
        "https",
        "www",
        "bit.ly",
        "link",
        ".com"
    ]

    lottery_words = [
        "win",
        "won",
        "prize",
        "lottery",
        "reward",
        "gift",
        "congratulations"
    ]

    # -----------------------------
    # Threat classification
    # -----------------------------

    # Check credential theft first
    if any(word in text_lower for word in credential_words):
        threat = "Credential Theft"

    # Bank phishing
    elif any(word in text_lower for word in bank_words):
        threat = "Bank Phishing"

    # Malicious links
    elif any(word in text_lower for word in link_words):
        threat = "Malicious Link"

    # Lottery scam
    elif any(word in text_lower for word in lottery_words):
        threat = "Lottery Scam"

    else:
        threat = "General Scam"

    return {
        "risk": "HIGH",
        "type": threat,
        "explanation": "Suspicious message detected"
    }