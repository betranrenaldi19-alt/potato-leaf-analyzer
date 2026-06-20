const StatisticsPage = {
  charts: {},

  async render(container) {
    container.innerHTML = `
      <div class="welcome-section">
        <h2 class="welcome-title">Statistik <span>Analisis</span></h2>
        <p class="welcome-subtitle">Ringkasan dan visualisasi data analisis penyakit</p>
      </div>
      
      <div class="stats-overview" id="statsOverview">
        <div class="stat-card"><div class="stat-content"><span class="stat-label">Memuat...</span></div></div>
        <div class="stat-card"><div class="stat-content"><span class="stat-label">Memuat...</span></div></div>
        <div class="stat-card"><div class="stat-content"><span class="stat-label">Memuat...</span></div></div>
        <div class="stat-card"><div class="stat-content"><span class="stat-label">Memuat...</span></div></div>
      </div>
      
      <div class="dashboard-grid">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title"><i data-lucide="pie-chart"></i> Distribusi Penyakit</h3>
          </div>
          <div class="card-body">
            <div class="chart-container" style="max-height:300px;display:flex;justify-content:center;">
              <canvas id="statDistChart"></canvas>
            </div>
          </div>
        </div>
        <div class="card">
          <div class="card-header">
            <h3 class="card-title"><i data-lucide="bar-chart-3"></i> Analisis per Bulan</h3>
          </div>
          <div class="card-body">
            <div class="chart-container" style="max-height:300px;">
              <canvas id="statMonthlyChart"></canvas>
            </div>
          </div>
        </div>
      </div>
      
      <div class="dashboard-grid" style="margin-top:20px;">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title"><i data-lucide="trending-up"></i> Trend Mingguan</h3>
          </div>
          <div class="card-body">
            <div class="chart-container" style="max-height:250px;">
              <canvas id="statWeeklyChart"></canvas>
            </div>
          </div>
        </div>
        <div class="card">
          <div class="card-header">
            <h3 class="card-title"><i data-lucide="download"></i> Export Data</h3>
          </div>
          <div class="card-body">
            <div style="text-align:center;padding:20px;">
              <div style="width:64px;height:64px;background:var(--primary-100);border-radius:50%;margin:0 auto 16px;display:flex;align-items:center;justify-content:center;">
                <i data-lucide="file-spreadsheet" style="width:32px;height:32px;color:var(--primary-400);"></i>
              </div>
              <h4 style="margin-bottom:8px;">Export Data Analisis</h4>
              <p style="color:var(--gray-500);font-size:0.85rem;margin-bottom:20px;">Download semua data analisis dalam format CSV</p>
              <button class="btn btn-primary" onclick="StatisticsPage.exportCSV()"><i data-lucide="download"></i> Download CSV</button>
            </div>
          </div>
        </div>
      </div>
    `;

    this.loadData();
    lucide.createIcons();
  },

  async loadData() {
    try {
      const result = await API.get('/api/statistics');
      if (!result.success) return;
      const d = result.data;

      // Overview cards
      document.getElementById('statsOverview').innerHTML = `
        <div class="stat-card">
          <div class="stat-icon total"><i data-lucide="scan-search"></i></div>
          <div class="stat-content">
            <div class="stat-value">${d.total_analyses.toLocaleString()}</div>
            <div class="stat-label">Total Analisis</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:rgba(16,185,129,0.15);color:var(--success);">
            <i data-lucide="target"></i>
          </div>
          <div class="stat-content">
            <div class="stat-value">${d.average_confidence ? d.average_confidence.toFixed(1) : 0}%</div>
            <div class="stat-label">Rata-rata Confidence</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon" style="background:rgba(59,130,246,0.15);color:var(--info);">
            <i data-lucide="award"></i>
          </div>
          <div class="stat-content">
            <div class="stat-value">${d.model_accuracy}%</div>
            <div class="stat-label">Akurasi Model</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="stat-icon healthy"><i data-lucide="heart-pulse"></i></div>
          <div class="stat-content">
            <div class="stat-value">${d.healthy_pct}%</div>
            <div class="stat-label">Tingkat Kesehatan</div>
          </div>
        </div>
      `;
      lucide.createIcons();

      // Destroy existing charts
      Object.values(this.charts).forEach(c => c.destroy());
      this.charts = {};

      // Distribution Chart
      const distCtx = document.getElementById('statDistChart');
      if (distCtx) {
        this.charts.dist = new Chart(distCtx, {
          type: 'doughnut',
          data: {
            labels: ['Healthy Leaf', 'Early Blight', 'Late Blight'],
            datasets: [{ data: [d.healthy_count, d.early_blight_count, d.late_blight_count], backgroundColor: ['#059669', '#fb923c', '#ef4444'], borderWidth: 2, borderColor: '#F4F7F6', cutout: '55%' }]
          },
          options: { responsive: true, maintainAspectRatio: true, plugins: { legend: { position: 'bottom', labels: { padding: 16, usePointStyle: true, pointStyle: 'circle', font: { size: 12 }, color: '#475569' } } } }
        });
      }

      // Monthly Chart
      const monthCtx = document.getElementById('statMonthlyChart');
      if (monthCtx) {
        this.charts.monthly = new Chart(monthCtx, {
          type: 'bar',
          data: {
            labels: d.monthly_data.map(m => m.month),
            datasets: [{ label: 'Jumlah Analisis', data: d.monthly_data.map(m => m.count), backgroundColor: 'rgba(5, 150, 105, 0.8)', borderColor: '#059669', borderWidth: 1, borderRadius: 8, maxBarThickness: 50 }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: { legend: { display: false } },
            scales: {
              y: { beginAtZero: true, grid: { color: 'rgba(5, 150, 105, 0.08)' }, ticks: { font: { size: 11 }, color: '#475569' } },
              x: { grid: { display: false }, ticks: { font: { size: 11 }, color: '#475569' } }
            }
          }
        });
      }

      // Weekly Line Chart
      const weekCtx = document.getElementById('statWeeklyChart');
      if (weekCtx) {
        this.charts.weekly = new Chart(weekCtx, {
          type: 'line',
          data: {
            labels: d.weekly_data.map(w => w.week),
            datasets: [{
              label: 'Analisis per Minggu',
              data: d.weekly_data.map(w => w.count),
              borderColor: '#059669',
              backgroundColor: 'rgba(5, 150, 105, 0.15)',
              fill: true,
              tension: 0.4,
              pointBackgroundColor: '#059669',
              pointBorderColor: '#F4F7F6',
              pointBorderWidth: 2,
              pointRadius: 5,
              pointHoverRadius: 7
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: { legend: { display: false } },
            scales: {
              y: { beginAtZero: true, grid: { color: 'rgba(5, 150, 105, 0.08)' }, ticks: { font: { size: 11 }, color: '#475569' } },
              x: { grid: { display: false }, ticks: { font: { size: 11 }, color: '#475569' } }
            }
          }
        });
      }
    } catch (err) {
      console.error('Failed to load statistics:', err);
    }
  },

  exportCSV() {
    showToast('Mengunduh file CSV...', 'info');
    window.location.href = '/api/statistics/export';
  }
};
