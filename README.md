## Distributed Data Lake Explorer

A full-stack, decoupled data lake application built to demonstrate modern data engineering principles. This project allows users to write and execute distributed SQL queries against raw CSV files stored in an S3-compatible object storage, visualized in real-time through a custom React UI.

## 🏗️ Architecture & Tech Stack

This project follows a strict separation of concerns (Storage ➔ Compute ➔ API ➔ UI), mirroring enterprise cloud architectures locally using Docker.

- **Frontend (UI):** React, Vite, Axios, Recharts
- **Backend (API):** Python, Flask, Flask-CORS, Trino Python Client
- **Compute Engine:** Trino (Distributed SQL Query Engine)
- **Object Storage:** MinIO (S3-Compatible)
- **Metadata Management:** Hive Metastore (Local File Connector)
- **Infrastructure:** Docker & Docker Compose

### Data Flow
`User Input (React)` ➔ `Flask API (Validation)` ➔ `Trino (Query)` ➔ `MinIO (Storage)` ➔ `JSON Response` ➔ `React Charts/Tables`

---

## 📋 Prerequisites

Before running this project, ensure you have the following installed on your machine:
- [Docker Desktop](https://www.docker.com/products/docker-desktop/)
- [Python 3.x](https://www.python.org/downloads/)
- [Node.js & npm](https://nodejs.org/)

---

## 🚀 Quick Start Guide

Follow these steps to bring the entire data lake infrastructure online.

### Step 1: Start the Data Infrastructure (Docker)
This spins up the MinIO storage bucket and the Trino compute cluster.
```bash
# Navigate to the project root
cd trino-project

# Start the containers in the background
docker compose up -d
Note: The raw data file (hr_data_cleaned.csv) is pre-mapped to the MinIO container via local volumes, and Trino is configured via interviewdetails123.properties to catalog this data automatically.

Step 2: Start the Backend API (Flask)
The stateless Python API acts as a secure bridge between the frontend and the Trino database.

Bash
# Open a new terminal and navigate to the backend
cd backend

# Create and activate a virtual environment (Windows)
python -m venv venv
.\venv\Scripts\activate
# (For Mac/Linux use: source venv/bin/activate)

# Install dependencies
pip install flask flask-cors trino

# Run the Flask server
python app.py
The API will now be listening on http://127.0.0.1:5000.

Step 3: Start the Frontend UI (React)
The frontend provides an interactive SQL editor and real-time visualization dashboards.

Bash
# Open a new terminal and navigate to the frontend
cd frontend

# Install Node dependencies
npm install

# Start the Vite development server
npm run dev
The UI will now be available at http://localhost:5173/.

🔒 Security Features Built-In
Query Interception: The Flask backend strictly validates incoming requests, rejecting DROP, DELETE, or ALTER commands before they reach the compute cluster.

CORS Protection: Cross-Origin Resource Sharing is strictly configured to protect API endpoints.

Network Isolation: Trino and MinIO communicate internally via a secure Docker bridge network.

📂 Project Structure (Monorepo)
Plaintext
trino-project/
├── docker-compose.yml                 # Infrastructure orchestration
├── interviewdetails123.properties     # Trino Hive catalog configuration
│
├── minio_data/                        # Local volume for MinIO Object Storage
├── trino_metadata/                    # Local volume for Hive Metastore
│
├── backend/                           # Python Flask API
│   ├── app.py                         # API routes, security, and DB connection
│   └── requirements.txt               
│
└── frontend/                          # React + Vite UI
    ├── src/
    │   ├── App.jsx                    # Core UI, Axios calls, and Recharts logic
    │   └── main.jsx                   
    └── package.json