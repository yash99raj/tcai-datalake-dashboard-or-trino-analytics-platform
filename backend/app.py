from flask import Flask, request, jsonify
from flask_cors import CORS
import trino

app = Flask(__name__)
CORS(app)

# ---------------------------------------------------------
# SECURITY CONFIGURATION
# In a real enterprise app, this lives in a hidden .env file!
# ---------------------------------------------------------
VALID_API_KEY = "trino-secure-key-2026"

@app.route('/query', methods=['POST'])
def run_query():
    # --- SECURITY LAYER 1: API KEY AUTHENTICATION ---
    # Check if the incoming request has the correct "ID Badge"
    client_key = request.headers.get('X-API-Key')
    if not client_key or client_key != VALID_API_KEY:
        return jsonify({"error": "Unauthorized: Invalid or missing API Key."}), 401

    # Extract the payload
    data = request.get_json()
    query = data.get('query', '')

    if not query:
        return jsonify({"error": "Bad Request: No SQL query provided."}), 400

    # --- SECURITY LAYER 2: SQL OPERATION WHITELISTING ---
    # Strip spaces and convert to uppercase to make checking easy
    safe_check = query.strip().upper()
    
    # We strictly forbid DROP, DELETE, INSERT, or UPDATE commands.
    if not (safe_check.startswith("SELECT") or safe_check.startswith("SHOW")):
        return jsonify({"error": "Forbidden: For security, only SELECT or SHOW queries are allowed."}), 403

    # --- EXECUTION (Only reached if all security checks pass) ---
    try:
        conn = trino.dbapi.connect(
            host='localhost',
            port=8080,
            user='admin',                   # <--- Make sure this comma is here!
            catalog='interviewdetails123',  
            schema='hr'                     
        )
        cur = conn.cursor()
        cur.execute(query)
        rows = cur.fetchall()
        
        # Safely handle queries that return no data (like empty tables)
        columns = [desc[0] for desc in cur.description] if cur.description else []
        
        return jsonify({"columns": columns, "data": rows})
        
    except Exception as e:
         #Print the real error 
        print("CRITICAL TRINO ERROR:", str(e))
        return jsonify({"error": f"Database Error: {str(e)}"}), 500

if __name__ == '__main__':
    # Running on standard local port 5000
    app.run(port=5000, debug=True)