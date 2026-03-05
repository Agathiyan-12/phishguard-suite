from flask import Flask, request, jsonify
from flask_cors import CORS
from detector import classify_message

# Create Flask app
app = Flask(__name__)

# Enable CORS so frontend can connect
CORS(app)

# Home route
@app.route("/")
def home():
    return "Cyber Threat Detection API Running"


# Detection API
@app.route("/detect", methods=["POST"])
def detect():

    data = request.get_json()

    if not data or "message" not in data:
        return jsonify({
            "error": "No message provided"
        }), 400

    text = data["message"]

    # classify message using model
    result = classify_message(text)

    return jsonify(result)


# Run server
if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000)