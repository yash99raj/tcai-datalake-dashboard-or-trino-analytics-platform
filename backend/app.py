import os
from flask import Flask, request, jsonify, abort
from flask_cors import CORS
import trino
from dotenv import load_dotenv

# Load the secret variables from your .env file into Python's memory
load_dotenv()

app = Flask(__name__)

# Verify the .env file exists and loaded correctly
VALID_API_KEY = os.getenv("TRINO_API_KEY")
if not VALID_API_KEY:
    raise ValueError("CRITICAL ERROR: TRINO_API_KEY is missing from the .env file.")

# ---------------------------------------------------------
CORS(app, origins=["http://localhost:5173", "http://127.0.0.1:5173"])


# You can extend this list later with office or staging IPs.
ALLOWED_IPS = {"127.0.0.1", "localhost"}

@app.before_request
def limit_remote_addr():
    if request.path == '/query':
        client_ip = request.remote_addr

        if client_ip not in ALLOWED_IPS:
            print(f"🚨 SECURITY ALERT: Blocked unauthorized access from IP: {client_ip}")
            abort(403)  # HTTP 403 Forbidden

@app.route('/query', methods=['POST'])
def run_query():


    data = request.get_json()
    query = data.get('query', '')

    if not query:
        return jsonify({"error": "Bad Request: No SQL query provided."}), 400

    # --- SECURITY LAYER 2: SQL OPERATION WHITELISTING ---
    safe_check = query.strip().upper()

    # We only allow SELECT and SHOW commands here.
    if not (safe_check.startswith("SELECT") or safe_check.startswith("SHOW")):
        return jsonify({"error": "Forbidden: For security, only SELECT or SHOW queries are allowed."}), 403

    # --- EXECUTION ---
    try:
        conn = trino.dbapi.connect(
            host='localhost',
            port=8080,
            user='admin',
            catalog='interviewdetails123',
            schema='hr'
        )
        cur = conn.cursor()
        cur.execute(query)
        rows = cur.fetchall()

        columns = [desc[0] for desc in cur.description] if cur.description else []

        return jsonify({"columns": columns, "data": rows})

    except Exception as e:
        print("CRITICAL TRINO ERROR:", str(e))
        return jsonify({"error": f"Database Error: {str(e)}"}), 500

if __name__ == '__main__':
    app.run(port=5000, debug=True)