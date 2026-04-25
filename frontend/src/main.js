import './style.css'

let currentChart = null; 
let globalColumns = []; 
let globalRows = [];

// DOM Elements
const runBtn = document.getElementById('runQueryBtn');
const sqlInput = document.getElementById('sqlInput');
const chartControls = document.getElementById('chartControls');
const chartColumnSelect = document.getElementById('chartColumn');
const chartTypeSelect = document.getElementById('chartType');
const tableContainer = document.getElementById('tableContainer');

// --- 1. UPLOAD & INGESTION LOGIC ---
// Make sure you have an input with id="csvFile" and a button with id="uploadBtn" in your HTML
const uploadBtn = document.getElementById('uploadBtn');
const fileInput = document.getElementById('csvFile');

if (uploadBtn && fileInput) {
    uploadBtn.addEventListener('click', async () => {
        const file = fileInput.files[0];
        if (!file) {
            alert("Please select a CSV file first!");
            return;
        }

        const formData = new FormData();
        formData.append('file', file);

        try {
            // Send the file to your Flask backend
            const response = await fetch('http://127.0.0.1:5000/ingest', {
                method: 'POST',
                body: formData,
                // Note: If you enforce API keys in the frontend, add the headers here
                headers: {
                    'X-API-KEY': 'mysecretkey123' // Replace with your exact .env key!
                }
            });

            const result = await response.json();

            if (response.ok) {
                alert("Success: " + result.message); 
                
                // Trigger the dictionary display!
                if (result.schema_mapping) {
                    displaySchemaMapping(result.schema_mapping);
                }
                
                // Helpful bonus: auto-fill the SQL box with the new table name
                if (result.table) {
                    sqlInput.value = `SELECT * FROM datalake.analytic.${result.table} LIMIT 10;`;
                }
            } else {
                alert("Upload Error: " + result.error);
            }
        } catch (error) {
            console.error("Upload failed", error);
            alert("Failed to connect to the backend ingestion route.");
        }
    });
}

// --- 2. SCHEMA DICTIONARY RENDERER ---
function displaySchemaMapping(mapping) {
    const dictionaryDiv = document.getElementById('schemaDictionary');
    const tbody = document.getElementById('mappingTableBody');
    
    // Clear any previous mappings
    tbody.innerHTML = ''; 

    // Loop through the dictionary and create table rows
    for (const [originalName, sqlName] of Object.entries(mapping)) {
        const tr = document.createElement('tr');
        tr.style.borderBottom = "1px solid #e2e8f0";
        tr.innerHTML = `
            <td style="padding: 8px; color: #64748b;">${originalName}</td>
            <td style="padding: 8px; font-weight: 600; color: #0f172a; font-family: monospace;">
                ${sqlName}
            </td>
        `;
        tbody.appendChild(tr);
    }
    
    // Reveal the dictionary to the user
    dictionaryDiv.style.display = 'block';
}


// --- 3. QUERY EXECUTION LOGIC ---
runBtn.addEventListener('click', async () => {
  const customQuery = sqlInput.value.trim();
  if (!customQuery) {
    alert("Please enter a SQL query!");
    return;
  }

  tableContainer.innerHTML = '<p style="color: #64748b;">Executing query in Trino...</p>';
  chartControls.style.display = 'none'; // Hide controls while loading

  try {
    const response = await fetch('http://127.0.0.1:5000/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: customQuery })
    });

    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'Query Failed. Check your SQL syntax.');

    globalColumns = result.columns;
    globalRows = result.rows;
    
    // Draw the HTML Table & Setup Charts
    renderTable(globalColumns, globalRows, tableContainer);
    setupChartControls(globalColumns);

  } catch (error) {
    tableContainer.innerHTML = `<p style="color: #ef4444; font-weight: bold;">Error: ${error.message}</p>`;
    if (currentChart) currentChart.destroy();
  }
});


// --- 4. SETUP CHART DROPDOWNS ---
function setupChartControls(columns) {
  if (!columns || columns.length === 0) return;

  chartColumnSelect.innerHTML = '';
  columns.forEach((col, index) => {
    const option = document.createElement('option');
    option.value = index;
    option.text = col;
    chartColumnSelect.appendChild(option);
  });

  if (columns.length > 1) {
    chartColumnSelect.value = 1;
  }

  chartControls.style.display = 'flex';
  renderChart();
}

chartColumnSelect.addEventListener('change', renderChart);
chartTypeSelect.addEventListener('change', renderChart);


// --- 5. RENDER CHART LOGIC ---
function renderChart() {
  if (!globalRows || globalRows.length === 0) return;

  const targetColIndex = parseInt(chartColumnSelect.value); 
  const chartType = chartTypeSelect.value;
  const colName = globalColumns[targetColIndex];
  
  const counts = {};

  globalRows.forEach(row => {
    const value = row[targetColIndex] !== null ? row[targetColIndex] : 'NULL';
    counts[value] = (counts[value] || 0) + 1;
  });

  const chartLabels = Object.keys(counts);
  const chartData = Object.values(counts);

  if (currentChart) currentChart.destroy();

  const ctx = document.getElementById('myChart').getContext('2d');
  currentChart = new Chart(ctx, {
    type: chartType, 
    data: {
      labels: chartLabels,
      datasets: [{
        label: 'Row Count',
        data: chartData,
        backgroundColor: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899', '#f97316'],
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      plugins: {
        title: {
          display: true,
          text: `Record Count Grouped By: ${colName}`,
          font: { size: 14 }
        }
      }
    }
  });
}


// --- 6. RENDER TABLE LOGIC ---
function renderTable(columns, rows, container) {
  if (!rows || rows.length === 0) {
    container.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📭</div><div class="empty-state-text">No data returned.</div></div>';
    return;
  }

  let html = '<table>';
  html += '<thead><tr>';
  columns.forEach(col => { html += `<th>${col}</th>`; });
  html += '</tr></thead><tbody>';
  
  rows.forEach(row => {
    html += '<tr>';
    row.forEach(cell => { html += `<td>${cell !== null ? cell : '<span style="color: var(--text-muted); font-style: italic;">NULL</span>'}</td>`; });
    html += '</tr>';
  });
  
  html += '</tbody></table>';
  container.innerHTML = html;
}


// --- 7. SUGGESTION BUTTON LOGIC ---
const suggestButtons = document.querySelectorAll('.suggest-btn');

suggestButtons.forEach(btn => {
  btn.addEventListener('click', (event) => {
    event.preventDefault();
    const queryToRun = btn.getAttribute('data-query');
    sqlInput.value = queryToRun;
    runBtn.click(); 
  });
});