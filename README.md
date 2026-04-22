# TCAI Datalake & Analytics Platform

A professional, full-stack data lake and analytics platform built with Trino, MinIO, Flask, and Vanilla JavaScript. 

This repository demonstrates a modern analytics architecture that enables distributed SQL queries against raw data stored in object storage, along with an automated data ingestion pipeline.

## 🏗️ Architecture & Tech Stack

### Tech Stack
- **Frontend (UI & Visualizations)**: HTML5, CSS3, Vanilla JavaScript, Chart.js, Vite
- **Backend (API & Orchestration)**: Python 3, Flask, Flask-CORS, Pandas (Schema Inference)
- **Data Engine**: Trino (Distributed SQL Query Engine)
- **Object Storage**: MinIO (S3-compatible storage)
- **Metadata**: Hive Metastore (file-based)
- **Infrastructure**: Docker, Docker Compose

### System Architecture
The platform is designed with two primary workflows: **Data Ingestion** and **Data Querying**.

```mermaid
flowchart TD
    %% Styling
    classDef frontend fill:#3b82f6,stroke:#1d4ed8,stroke-width:2px,color:#fff
    classDef backend fill:#10b981,stroke:#047857,stroke-width:2px,color:#fff
    classDef storage fill:#f59e0b,stroke:#b45309,stroke-width:2px,color:#fff
    classDef engine fill:#8b5cf6,stroke:#5b21b6,stroke-width:2px,color:#fff

    subgraph User Interface
        UI[Frontend Dashboard\nVanilla JS / Chart.js]:::frontend
    end

    subgraph Backend Services
        API[Flask API Gateway]:::backend
        Schema[Pandas Schema\nInference]:::backend
        Uploader[MinIO Uploader]:::backend
    end

    subgraph Data Lake Infrastructure
        Trino{Trino SQL Engine}:::engine
        MinIO[(MinIO Object Storage)]:::storage
    end

    %% Ingestion Flow
    API -.->|1. Upload CSV POST /ingest| Schema
    Schema -.->|2. Infer SQL Schema| Uploader
    Uploader -.->|3. Upload CSV File| MinIO
    API -.->|4. Create External Table| Trino
    
    %% Query Flow
    UI -->|A. SQL Query POST /query| API
    API -->|B. Execute Query| Trino
    Trino -->|C. Read Data Files| MinIO
    MinIO -->|D. Return Raw Data| Trino
    Trino -->|E. Return JSON Rows| API
    API -->|F. Render UI & Charts| UI
```

## 🗄️ Entity Relationship (ER) Diagram

The datalake currently houses HR-related datasets. Below is the inferred schema structure for the `employees` data.

```mermaid
erDiagram
    EMPLOYEES {
        string name
        string status
        string current_package
        string offer_in_hand
        string serving_notice_periodyn
        string last_day_of_working
        string total_work_exp_relevant
        string exp_genaiocrllmrag
        string exp_in_finance
        string possible_reason_to_join_or_reject_offer
        string selected_for_interview
        string selected_for_next_round
        string comments
    }
```

## 🚀 Setup Guide for Other Developers

Follow these instructions to set up the TCAI Datalake on your local machine.

### Prerequisites
- **Docker & Docker Compose** installed
- **Python 3.10+** installed
- **Node.js (v18+) & npm** installed

### Step 1: Start the Infrastructure (MinIO & Trino)
1. Clone this repository to your local machine.
2. Open a terminal in the root `trino-project` directory.
3. Start the containers in detached mode:
   ```bash
   docker compose up -d
   ```
   *Note: This spins up MinIO at `http://localhost:9001` (Creds: `minioadmin` / `minioadmin`) and Trino at `http://localhost:8080`.*

### Step 2: Configure and Run the Backend
1. Open a new terminal and navigate to the `backend` folder:
   ```bash
   cd backend
   ```
2. Create and activate a Python virtual environment:
   ```bash
   # On Windows
   python -m venv venv
   venv\Scripts\activate
   
   # On Mac/Linux
   python3 -m venv venv
   source venv/bin/activate
   ```
3. Install the required Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Configure environment variables by creating a `.env` file in the `backend` directory:
   ```bash
   echo TRINO_API_KEY=your_secret_key > .env
   ```
5. Start the Flask server:
   ```bash
   python app.py
   ```
   *The API will run locally at `http://127.0.0.1:5000`.*

### Step 3: Launch the Frontend UI
1. Open another terminal and navigate to the `frontend` directory:
   ```bash
   cd frontend
   ```
2. Install Node.js dependencies:
   ```bash
   npm install
   ```
3. Start the Vite development server:
   ```bash
   npm run dev
   ```
   *The UI will be accessible at `http://localhost:5173`.*

## 🛡️ Security Features
- **API Key Authentication**: Required for the `/ingest` pipeline.
- **Query Whitelisting**: Blocks malicious queries (DROP, DELETE, UPDATE) and only allows `SELECT` and `SHOW`.
- **CORS Protection**: Restricted to local frontend origins.
- **IP Whitelisting**: Only localhost connections are permitted for executing queries.

## 💡 Usage Example
Once the setup is complete, open your browser to `http://localhost:5173`. You can type SQL queries directly into the explorer.
Try running:
```sql
SELECT status, COUNT(*) AS total_candidates 
FROM employees 
GROUP BY status 
ORDER BY total_candidates DESC;
```
