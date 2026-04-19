# Distributed Data Lake Explorer

A professional, full-stack proof of concept for a local data lake and analytics platform built with Trino, MinIO, Flask, and Vanilla JavaScript.

This repository demonstrates a modern analytics architecture that enables distributed SQL queries against raw data stored in object storage, with results rendered in an interactive dashboard.

## Key Capabilities
- Run read-only SQL queries against CSV datasets using Trino
- Store source data in MinIO as S3-compatible object storage
- Expose a secured Flask API for query execution
- Display results in a web dashboard with tables and charts
- Containerize services using Docker Compose for easy local deployment

## Architecture Overview
```text
Frontend (HTML, CSS, Vanilla JS)
        ↓
Flask API (query validation and proxy)
        ↓
Trino (distributed SQL engine)
        ↓
MinIO (object storage)
```

## Technology Stack
- Frontend: HTML, CSS, Vanilla JavaScript
- - Backend: Flask, Flask-CORS, Trino Python client, python-dotenv
- Query engine: Trino
- Storage: MinIO (S3-compatible)
- Metadata: Hive metastore (file-based)
- Orchestration: Docker, Docker Compose

## Repository Structure
```text
trino-project/
├── docker-compose.yml
├── interviewdetails123.properties
├── minio_data/           # Local object storage data (not committed)
├── trino_metadata/       # Trino/Hive metadata storage (not committed)
├── backend/
│   ├── app.py
│   └── requirements.txt
└── frontend/
    ├── index.html
    ├── main.js
    ├── style.css
    └── package.json
```

## Setup Instructions
### Prerequisites
- Docker & Docker Compose
- Python 3.x
- Node.js (for the frontend development server)

### 1. Start infrastructure
```bash
git clone <your-repo-url>
cd trino-project
docker compose up -d
```

This starts:
- MinIO at `http://localhost:9001`
- Trino at `http://localhost:8080`

Default MinIO credentials:
- username: `minioadmin`
- password: `minioadmin`

### 2. Configure backend
```bash
cd backend
python -m venv venv
venv\Scripts\activate      # Windows
# source venv/bin/activate  # Linux/Mac
pip install -r requirements.txt

# Create .env file
echo TRINO_API_KEY=your_secret_key > .env

python app.py
```

The Flask backend runs at:
- `http://127.0.0.1:5000`

### 3. Launch frontend
```bash
cd ../frontend
npm install
npm run dev
```

The frontend will be available at:
- `http://localhost:5173`

## How It Works
1. The user enters a SQL query in the UI.
2. The frontend sends the query to the Flask backend.
3. The backend validates the request and enforces simple security rules.
4. Trino executes the query against data stored in MinIO.
5. The backend returns results as JSON.
6. The dashboard renders results in a table and charts.

## Features
## Features
- Read-only SQL query execution (SELECT / SHOW only)
- Frontend visualization with dynamic charts
- Secure API access using:
  - CORS protection
  - IP whitelisting
  - Query validation
  - Environment-based API key management (.env)

  ## Security Layers
- Layer 1: CORS restriction (only local frontend allowed)
- Layer 2: IP whitelisting for API access
- Layer 3: SQL query whitelisting (prevents DROP/DELETE)
- Layer 4: Environment-based secret management using .env

## Sample Queries
```sql
SHOW TABLES;

SELECT * FROM employees LIMIT 10;

SELECT department_name, COUNT(*)
FROM employees
GROUP BY department_name
ORDER BY COUNT(*) DESC;
```

## Notes
- `minio_data/` and `trino_metadata/` contain local runtime data and metadata.
- These folders are not intended to be committed to source control.
- Trino is configured to query data via a Hive-compatible connector.

## Future Improvements
- Add user authentication and role-based access control
- Implement query history and audit logging
- Provide a dataset upload flow in the frontend
- Add query caching and performance tuning
- Support Kubernetes deployment for production-like environments

## Summary
This project provides a simple, local example of a distributed query platform using open-source tools. It is designed for experimentation, learning, and prototyping data lake workflows.
