import os
import tempfile
from flask import Flask, request, jsonify, abort
from flask_cors import CORS
import trino
from dotenv import load_dotenv
from werkzeug.utils import secure_filename

# Import our custom helper scripts
from schema_inference import generate_trino_schema
from minio_uploader import upload_to_minio

# Load the secret variables from your .env file into Python's memory
load_dotenv()

app = Flask(__name__)

# Verify the .env file exists and loaded correctly
VALID_API_KEY = os.getenv("TRINO_API_KEY")
if not VALID_API_KEY:
    raise ValueError("CRITICAL ERROR: TRINO_API_KEY is missing from the .env file.")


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


# ROUTE 1: THE DASHBOARD QUERY ENGINE
@app.route('/query', methods=['POST'])
def run_query():
    data = request.json
    if not data or 'query' not in data:
        return jsonify({'error': 'No SQL query provided'}), 400
        
    sql_query = data['query'].strip().rstrip(';').strip()
    
    # Security Whitelist: Only allow SELECT and SHOW queries
    if not sql_query.strip().upper().startswith(("SELECT", "SHOW")):
        return jsonify({'error': 'Security blocked: Only SELECT and SHOW queries are allowed'}), 403

    try:
        # Connect to Trino
        conn = trino.dbapi.connect(
            host='localhost',
            port=8080,
            user='admin',
            catalog='interviewdetails123',  # Using your required Hive Metastore catalog
            schema='hr'
        )
        cur = conn.cursor()
        cur.execute(sql_query)
        rows = cur.fetchall()
        
        # Extract column headers
        columns = [desc[0] for desc in cur.description] if cur.description else []
        
        return jsonify({
            'columns': columns,
            'rows': rows
        }), 200
        
    except Exception as e:
        return jsonify({'error': str(e)}), 500

# ROUTE 2: THE AUTOMATED INGESTION PIPELINE
@app.route('/ingest', methods=['POST'])
def ingest_data():

    # 1. Security Check
    api_key = request.headers.get('X-API-Key')
    if api_key != VALID_API_KEY:
        abort(401, description="Invalid or missing API Key")

    # 2. Grab the uploaded file
    if 'file' not in request.files:
        return jsonify({"error": "No file part in the request"}), 400
    
    file = request.files['file']
    if file.filename == '':
        return jsonify({"error": "No file selected"}), 400

    if file and file.filename.endswith('.csv'):
        # Secure the filename (removes spaces/weird characters)
        filename = secure_filename(file.filename)
        
        # Save it temporarily so our scripts can read it
        temp_dir = tempfile.gettempdir()
        temp_path = os.path.join(temp_dir, filename)
        file.save(temp_path)

        try:
            # Step A: Guess the Schema (Pandas)
            print(f"Analyzing schema for {filename}...")
            sql_schema = generate_trino_schema(temp_path)
            
            # Step B: Upload to MinIO
            print("Uploading to MinIO...")
            table_name, s3_path = upload_to_minio(temp_path)
            
            # Step C: Tell Trino to create the table
            print(f"Registering table '{table_name}' in Trino...")
            
            create_table_query = f"""
            CREATE TABLE IF NOT EXISTS interviewdetails123.hr.{table_name} (
                {sql_schema}
            )
            WITH (
                format = 'CSV',
                external_location = '{s3_path}',
                skip_header_line_count = 1
            )
            """
            
            # Connect to Trino and execute the query
            conn = trino.dbapi.connect(
                host='localhost',
                port=8080,
                user='admin',
                catalog='interviewdetails123',  # Using your required Hive Metastore catalog
                schema='hr'
            )
            cur = conn.cursor()
            cur.execute(create_table_query)
            cur.fetchall() # Wait for Trino to finish
            
            # Clean up the temporary file
            os.remove(temp_path)
            
            return jsonify({
                "status": "success",
                "message": f"Table '{table_name}' successfully ingested and registered!",
                "table_name": table_name,
                "s3_location": s3_path
            }), 200
            
        except Exception as e:
            # If anything fails, clean up the temp file and return the error
            if os.path.exists(temp_path):
                os.remove(temp_path)
            return jsonify({"error": str(e)}), 500
            
    return jsonify({"error": "Only .csv files are supported"}), 400



# SERVER START
if __name__ == '__main__':
    app.run(port=5000, debug=True)