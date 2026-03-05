from flask import Flask, request, jsonify

app = Flask(__name__)

# -------------------------
# HOME PAGE
# -------------------------
@app.route("/")
def home():
    return "Cyber Threat Detection API Running"


# -------------------------
# EMAIL SCAN API
# -------------------------
@app.route("/scan-email", methods=["POST"])
def scan_email():

    data = request.get_json()

    email = data.get("email")

    result = {
        "email": email,
        "threat_level": "Low",
        "message": "No phishing detected"
    }

    return jsonify(result)


# -------------------------
# START SERVER
# -------------------------
if __name__ == "__main__":
    app.run(debug=True)