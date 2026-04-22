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

// 1. Listen for the Execute Button
runBtn.addEventListener('click', async () => {
  const customQuery = sqlInput.value.trim();
  if (!customQuery) {
    alert("Please enter a SQL query!");
    return;
  }

  tableContainer.innerHTML = '<p style="color: #64748b;">Executing query in Trino...</p>';
  chartControls.style.display = 'none'; // Hide controls while loading

  try {
    // Send the user's custom query instead of the hardcoded one
    const response = await fetch('http://127.0.0.1:5000/query', {
    method: 'POST',
    headers: {
        'Content-Type': 'application/json'
        
    },
    body: JSON.stringify({ query: customQuery })
});

    if (!response.ok) throw new Error('Query Failed. Check your SQL syntax.');

    const result = await response.json();
    globalColumns = result.columns;
    globalRows = result.rows;
    
    // Draw the HTML Table
    renderTable(globalColumns, globalRows, tableContainer);
    
    // Setup Chart Configurator
    setupChartControls(globalColumns);

  } catch (error) {
    tableContainer.innerHTML = `<p style="color: #ef4444; font-weight: bold;">Error: ${error.message}</p>`;
    if (currentChart) currentChart.destroy();
  }
});

// 2. Setup the Dropdowns for the Chart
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

  // Show the controls
  chartControls.style.display = 'flex';

  renderChart();
}

chartColumnSelect.addEventListener('change', renderChart);
chartTypeSelect.addEventListener('change', renderChart);

// 3. Draw the Chart dynamically based on UI selections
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

  if (currentChart) {
    currentChart.destroy();
  }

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

// 4. Draw the Table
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
// --- 5. SUGGESTION BUTTON LOGIC ---
const suggestButtons = document.querySelectorAll('.suggest-btn');

suggestButtons.forEach(btn => {
  btn.addEventListener('click', (event) => {
    event.preventDefault();
    
    const queryToRun = btn.getAttribute('data-query');
    
    sqlInput.value = queryToRun;
    
    runBtn.click(); 
  });
});