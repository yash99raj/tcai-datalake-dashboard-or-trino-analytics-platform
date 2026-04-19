import './style.css'

let currentChart = null; 
let globalColumns = []; // Store data so we can redraw charts without re-querying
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
    // Send the user's custom query instead of the hardcoded one!
    const response = await fetch('http://127.0.0.1:5000/query', {
      method: 'POST',
      headers: { 
        'Content-Type': 'application/json',
        'X-API-Key': 'trino-secure-key-2026' // Our new security pass!
      },
      body: JSON.stringify({ query: customQuery }) 
    });

    if (!response.ok) throw new Error('Query Failed. Check your SQL syntax.');

    const result = await response.json();
    globalColumns = result.columns;
    globalRows = result.data;
    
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

  // Populate the "Group By" dropdown with the columns we just got back
  chartColumnSelect.innerHTML = '';
  columns.forEach((col, index) => {
    const option = document.createElement('option');
    option.value = index;
    option.text = col;
    chartColumnSelect.appendChild(option);
  });

  // Default to the second column (usually a good categorical column like 'Department') if it exists
  if (columns.length > 1) {
    chartColumnSelect.value = 1;
  }

  // Show the controls
  chartControls.style.display = 'flex';

  // Draw the initial chart
  renderChart();
}

// Listen for changes on the dropdowns to instantly redraw the chart
chartColumnSelect.addEventListener('change', renderChart);
chartTypeSelect.addEventListener('change', renderChart);

// 3. Draw the Chart dynamically based on UI selections
function renderChart() {
  if (!globalRows || globalRows.length === 0) return;

  const targetColIndex = parseInt(chartColumnSelect.value); 
  const chartType = chartTypeSelect.value;
  const colName = globalColumns[targetColIndex];
  
  const counts = {};

  // Group data based on the user's selected column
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
    container.innerHTML = '<p>No data returned.</p>';
    return;
  }

  let html = '<table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 13px;">';
  html += '<thead><tr style="background-color: #f8fafc; border-bottom: 2px solid #cbd5e1;">';
  columns.forEach(col => { html += `<th style="padding: 12px; color: #334155;">${col}</th>`; });
  html += '</tr></thead><tbody>';
  
  rows.forEach(row => {
    html += '<tr style="border-bottom: 1px solid #f1f5f9; hover:bg-slate-50">';
    row.forEach(cell => { html += `<td style="padding: 10px; color: #475569;">${cell !== null ? cell : '<span style="color:#cbd5e1">NULL</span>'}</td>`; });
    html += '</tr>';
  });
  
  html += '</tbody></table>';
  container.innerHTML = html;
}
// --- 5. SUGGESTION BUTTON LOGIC ---
const suggestButtons = document.querySelectorAll('.suggest-btn');

suggestButtons.forEach(btn => {
  btn.addEventListener('click', (event) => {
    // Prevent the button from doing anything weird
    event.preventDefault();
    
    // 1. Grab the SQL query hidden inside the button's data-query attribute
    const queryToRun = btn.getAttribute('data-query');
    
    // 2. Put that text into the text area so the user can see it
    sqlInput.value = queryToRun;
    
    // 3. Automatically click the big blue "Execute Query" button for them!
    runBtn.click(); 
  });
});