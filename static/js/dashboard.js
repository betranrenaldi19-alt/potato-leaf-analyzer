const DashboardPage = {
  async render(container) {
    container.innerHTML = `
      <div class="welcome-section">
        <h2 class="welcome-title">Selamat datang, <span>Betran</span></h2>
        <p class="welcome-subtitle">Pantau dan analisis penyakit daun kentang dengan bantuan AI</p>
      </div>
      
      <div class="stats-grid" id="statsGrid">
        <!-- Stats cards loaded dynamically -->
        <div class="stat-card"><div class="stat-content"><span class="stat-label">Memuat data...</span></div></div>
        <div class="stat-card"><div class="stat-content"><span class="stat-label">Memuat data...</span></div></div>
        <div class="stat-card"><div class="stat-content"><span class="stat-label">Memuat data...</span></div></div>
        <div class="stat-card"><div class="stat-content"><span class="stat-label">Memuat data...</span></div></div>
      </div>
      
      <div class="dashboard-grid">
        <div>
          <div class="dashboard-grid" style="grid-template-columns: 1fr 1fr;">
            <!-- Upload Card -->
            <div class="card">
              <div class="card-header">
                <h3 class="card-title"><i data-lucide="cloud-upload"></i> Upload Gambar Daun</h3>
              </div>
              <div class="card-body">
                <div class="upload-zone" id="dashUploadZone">
                  <div class="upload-icon"><i data-lucide="upload"></i></div>
                  <p class="upload-text">Drag & drop gambar di sini</p>
                  <p class="upload-hint">atau klik untuk memilih file</p>
                  <p class="upload-formats">Format: JPG, PNG, JPEG • Maks. 10MB</p>
                  <input type="file" id="dashFileInput" accept="image/*" hidden>
                </div>
                <img id="dashPreview" class="upload-preview" style="display:none;">
                <button class="btn-analyze" id="dashAnalyzeBtn" style="display:none;">
                  <i data-lucide="scan-search"></i> Analisis Sekarang
                </button>
              </div>
            </div>
            
            <!-- Prediction Result Card -->
            <div class="card">
              <div class="card-header">
                <h3 class="card-title"><i data-lucide="activity"></i> Hasil Prediksi</h3>
              </div>
              <div class="card-body">
                <div id="dashPredictionResult" class="prediction-placeholder">
                  <div style="width:80px;height:80px;background:var(--gray-100);border-radius:var(--border-radius);margin:0 auto 12px;display:flex;align-items:center;justify-content:center;">
                    <i data-lucide="leaf" style="width:40px;height:40px;color:var(--gray-300);"></i>
                  </div>
                  <h4 style="color:var(--gray-600);font-size:0.95rem;">Belum ada gambar</h4>
                  <p style="font-size:0.8rem;">Upload gambar daun terlebih dahulu untuk melihat hasil prediksi</p>
                </div>
              </div>
            </div>
          </div>
          
          <!-- Recent History Card -->
          <div class="card" style="margin-top:20px;">
            <div class="card-header">
              <h3 class="card-title"><i data-lucide="clock"></i> Riwayat Analisis Terbaru</h3>
            </div>
            <div class="card-body">
              <div class="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Tanggal</th>
                      <th>Gambar</th>
                      <th>Hasil Prediksi</th>
                      <th>Confidence</th>
                      <th>Aksi</th>
                    </tr>
                  </thead>
                  <tbody id="dashHistoryBody">
                    <tr><td colspan="5" style="text-align:center;color:var(--gray-400);padding:20px;">Memuat data...</td></tr>
                  </tbody>
                </table>
              </div>
              <div style="text-align:center;margin-top:16px;">
                <a href="#history" class="link-primary">Lihat semua riwayat</a>
              </div>
            </div>
          </div>
        </div>
        
        <!-- Right Column -->
        <div>
          <!-- Distribution Chart -->
          <div class="card">
            <div class="card-header">
              <h3 class="card-title"><i data-lucide="pie-chart"></i> Distribusi Penyakit</h3>
            </div>
            <div class="card-body">
              <div class="chart-container" style="max-height:250px;">
                <canvas id="dashDistributionChart"></canvas>
              </div>
              <div id="dashDistributionLegend" class="chart-legend"></div>
            </div>
          </div>
          
          <!-- Monthly Chart -->
          <div class="card" style="margin-top:20px;">
            <div class="card-header">
              <h3 class="card-title"><i data-lucide="bar-chart-3"></i> Analisis per Bulan</h3>
            </div>
            <div class="card-body">
              <div class="chart-container" style="max-height:200px;">
                <canvas id="dashMonthlyChart"></canvas>
              </div>
            </div>
          </div>
          
          <!-- Model Info -->
          <div class="model-info" style="margin-top:20px;">
            <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px;">
              <div style="width:40px;height:40px;background:rgba(255,255,255,0.15);border-radius:10px;display:flex;align-items:center;justify-content:center;">
                <i data-lucide="cpu" style="width:22px;height:22px;"></i>
              </div>
              <div>
                <h3 style="margin:0;font-size:1rem;">Sistem Deteksi Penyakit Daun Kentang</h3>
              </div>
            </div>
            <p>Sistem ini menggunakan model deep learning MobileNetV2 yang dilatih untuk mendeteksi tiga kelas utama: Early Blight, Late Blight, dan Healthy Leaf.</p>
            <div class="model-accuracy">
              <i data-lucide="check-circle" class="model-accuracy-icon"></i>
              <span>Akurasi Model: 96.8%</span>
            </div>
          </div>
        </div>
      </div>
    `;
    
    this.setupUpload(container);
    this.loadStats();
    this.loadHistory();
    this.loadCharts();
    lucide.createIcons();
  },

  setupUpload(container) {
    const zone = document.getElementById('dashUploadZone');
    const fileInput = document.getElementById('dashFileInput');
    const preview = document.getElementById('dashPreview');
    const analyzeBtn = document.getElementById('dashAnalyzeBtn');
    let selectedFile = null;

    zone.addEventListener('click', () => fileInput.click());
    zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('drag-over'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
    zone.addEventListener('drop', (e) => {
      e.preventDefault();
      zone.classList.remove('drag-over');
      if (e.dataTransfer.files.length) handleFile(e.dataTransfer.files[0]);
    });
    fileInput.addEventListener('change', (e) => {
      if (e.target.files.length) handleFile(e.target.files[0]);
    });

    function handleFile(file) {
      if (!file.type.startsWith('image/')) {
        showToast('File harus berupa gambar!', 'error');
        return;
      }
      if (file.size > 10 * 1024 * 1024) {
        showToast('Ukuran file maksimal 10MB!', 'error');
        return;
      }
      selectedFile = file;
      const reader = new FileReader();
      reader.onload = (e) => {
        preview.src = e.target.result;
        preview.style.display = 'block';
        analyzeBtn.style.display = 'flex';
        zone.style.display = 'none';
      };
      reader.readAsDataURL(file);
    }

    analyzeBtn.addEventListener('click', async () => {
      if (!selectedFile) return;
      showLoading();
      try {
        const formData = new FormData();
        formData.append('file', selectedFile);
        const result = await API.post('/api/predict', formData);
        hideLoading();
        if (result.success) {
          showToast('Analisis berhasil!', 'success');
          DashboardPage.showPrediction(result.data);
          DashboardPage.loadStats();
          DashboardPage.loadHistory();
          DashboardPage.loadCharts();
        } else {
          showToast(result.error || 'Gagal menganalisis gambar', 'error');
        }
      } catch (err) {
        hideLoading();
        showToast('Terjadi kesalahan: ' + err.message, 'error');
      }
    });
  },

  showPrediction(data) {
    const predClass = getPredictionClass(data.prediction);
    const container = document.getElementById('dashPredictionResult');
    container.className = 'prediction-result';
    container.innerHTML = `
      <img src="${data.image_url}" class="prediction-image" alt="Hasil">
      
      ${data.warning ? `
        <div class="warning-alert" style="margin-top:12px;padding:10px 14px;background:rgba(231,111,81,0.15);border-left:3px solid var(--warning);border-radius:8px;text-align:left;display:flex;gap:8px;align-items:flex-start;color:var(--warning);font-size:0.8rem;line-height:1.3;">
          <i data-lucide="alert-triangle" style="width:18px;height:18px;flex-shrink:0;color:var(--warning);"></i>
          <div>
            <strong style="display:block;margin-bottom:2px;color:var(--warning);">Peringatan Karakteristik Daun</strong>
            ${data.warning}
          </div>
        </div>
      ` : ''}

      <div style="margin-top:12px;">
        <span class="prediction-label ${predClass}">
          <span class="badge-dot ${predClass}"></span>
          ${data.prediction}
        </span>
      </div>
      <div class="confidence-bar" style="margin-top:16px;">
        <div class="confidence-fill" style="width:${(data.confidence * 100).toFixed(1)}%;background:${predClass === 'healthy' ? 'var(--success)' : predClass === 'early-blight' ? 'var(--warning)' : 'var(--danger)'};"></div>
      </div>
      <p class="confidence-text">Confidence: ${(data.confidence * 100).toFixed(1)}%</p>
      <div class="prob-bars" style="margin-top:16px;text-align:left;">
        <div class="prob-item">
          <div class="prob-item-header"><span>Early Blight</span><span>${(data.probabilities.early_blight * 100).toFixed(1)}%</span></div>
          <div class="prob-bar"><div class="prob-fill" style="width:${(data.probabilities.early_blight * 100)}%;background:var(--warning);"></div></div>
        </div>
        <div class="prob-item">
          <div class="prob-item-header"><span>Healthy</span><span>${(data.probabilities.healthy * 100).toFixed(1)}%</span></div>
          <div class="prob-bar"><div class="prob-fill" style="width:${(data.probabilities.healthy * 100)}%;background:var(--success);"></div></div>
        </div>
        <div class="prob-item">
          <div class="prob-item-header"><span>Late Blight</span><span>${(data.probabilities.late_blight * 100).toFixed(1)}%</span></div>
          <div class="prob-bar"><div class="prob-fill" style="width:${(data.probabilities.late_blight * 100)}%;background:var(--danger);"></div></div>
        </div>
      </div>
    `;
    lucide.createIcons();
  },

  async loadStats() {
    try {
      const result = await API.get('/api/statistics');
      if (result.success) {
        const d = result.data;
        document.getElementById('statsGrid').innerHTML = `
          <div class="stat-card">
            <div class="stat-icon total"><i data-lucide="scan-search"></i></div>
            <div class="stat-content">
              <div class="stat-value">${d.total_analyses.toLocaleString()}</div>
              <div class="stat-label">Total Analisis</div>
              <div class="stat-sublabel">Keseluruhan analisis</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon early-blight"><i data-lucide="alert-triangle"></i></div>
            <div class="stat-content">
              <div class="stat-value">${d.early_blight_count}</div>
              <div class="stat-label">Early Blight</div>
              <div class="stat-sublabel">${d.distribution.early_blight}% dari total</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon late-blight"><i data-lucide="alert-circle"></i></div>
            <div class="stat-content">
              <div class="stat-value">${d.late_blight_count}</div>
              <div class="stat-label">Late Blight</div>
              <div class="stat-sublabel">${d.distribution.late_blight}% dari total</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon healthy"><i data-lucide="check-circle"></i></div>
            <div class="stat-content">
              <div class="stat-value">${d.healthy_count}</div>
              <div class="stat-label">Healthy Leaf</div>
              <div class="stat-sublabel">${d.distribution.healthy}% dari total</div>
            </div>
          </div>
        `;
        lucide.createIcons();
      }
    } catch (err) {
      console.error('Failed to load stats:', err);
    }
  },

  async loadHistory() {
    try {
      const result = await API.get('/api/history?page=1&per_page=4');
      const tbody = document.getElementById('dashHistoryBody');
      if (result.success && result.data.items.length > 0) {
        tbody.innerHTML = result.data.items.map(item => {
          const predClass = getPredictionClass(item.prediction);
          return `
            <tr>
              <td>${formatDate(item.created_at)}</td>
              <td><img src="${item.image_url}" class="table-img" alt=""></td>
              <td><span class="badge ${predClass}"><span class="badge-dot ${predClass}"></span> ${item.prediction}</span></td>
              <td>${(item.confidence * 100).toFixed(1)}%</td>
              <td><button class="btn-detail" onclick="DashboardPage.viewDetail(${item.id})"><i data-lucide="eye" style="width:14px;height:14px;"></i> Detail</button></td>
            </tr>
          `;
        }).join('');
        lucide.createIcons();
      } else {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--gray-400);padding:20px;">Belum ada riwayat analisis</td></tr>';
      }
    } catch (err) {
      console.error('Failed to load history:', err);
    }
  },

  async viewDetail(id) {
    try {
      const result = await API.get(`/api/history/${id}`);
      if (result.success) {
        const d = result.data;
        const predClass = getPredictionClass(d.prediction);
        showModal('Detail Analisis', `
          <div style="text-align:center;margin-bottom:20px;">
            <img src="${d.image_url}" style="max-width:200px;max-height:200px;border-radius:12px;object-fit:cover;">
          </div>

          ${d.warning ? `
            <div class="warning-alert" style="padding:10px 14px;background:rgba(231,111,81,0.15);border-left:3px solid var(--warning);border-radius:8px;text-align:left;display:flex;gap:8px;align-items:flex-start;color:var(--warning);font-size:0.8rem;line-height:1.3;margin-bottom:16px;">
              <i data-lucide="alert-triangle" style="width:18px;height:18px;flex-shrink:0;color:var(--warning);"></i>
              <div>
                <strong style="display:block;margin-bottom:2px;color:var(--warning);">Peringatan Karakteristik Daun</strong>
                ${d.warning}
              </div>
            </div>
          ` : ''}

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:16px;">
            <div><strong>Tanggal:</strong><br>${formatDate(d.created_at)}</div>
            <div><strong>File:</strong><br>${d.original_filename}</div>
            <div><strong>Prediksi:</strong><br><span class="badge ${predClass}"><span class="badge-dot ${predClass}"></span> ${d.prediction}</span></div>
            <div><strong>Confidence:</strong><br>${(d.confidence * 100).toFixed(1)}%</div>
          </div>
          <div class="prob-bars">
            <div class="prob-item"><div class="prob-item-header"><span>Early Blight</span><span>${(d.probabilities.early_blight * 100).toFixed(1)}%</span></div><div class="prob-bar"><div class="prob-fill" style="width:${d.probabilities.early_blight * 100}%;background:var(--warning);"></div></div></div>
            <div class="prob-item"><div class="prob-item-header"><span>Healthy</span><span>${(d.probabilities.healthy * 100).toFixed(1)}%</span></div><div class="prob-bar"><div class="prob-fill" style="width:${d.probabilities.healthy * 100}%;background:var(--success);"></div></div></div>
            <div class="prob-item"><div class="prob-item-header"><span>Late Blight</span><span>${(d.probabilities.late_blight * 100).toFixed(1)}%</span></div><div class="prob-bar"><div class="prob-fill" style="width:${d.probabilities.late_blight * 100}%;background:var(--danger);"></div></div></div>
          </div>
          ${d.description ? `<div class="disease-info" style="margin-top:16px;"><h4>Tentang Penyakit</h4><p>${d.description}</p></div>` : ''}
          ${d.treatment ? `<div class="disease-info" style="margin-top:12px;"><h4>Rekomendasi Penanganan</h4><p>${d.treatment}</p></div>` : ''}
        `);
        lucide.createIcons();
      }
    } catch (err) {
      showToast('Gagal memuat detail', 'error');
    }
  },

  distributionChart: null,
  monthlyChart: null,

  async loadCharts() {
    try {
      const result = await API.get('/api/statistics');
      if (!result.success) return;
      const d = result.data;

      // Destroy existing charts
      if (this.distributionChart) this.distributionChart.destroy();
      if (this.monthlyChart) this.monthlyChart.destroy();

      // Distribution Pie Chart
      const distCtx = document.getElementById('dashDistributionChart');
      if (distCtx) {
        this.distributionChart = new Chart(distCtx, {
          type: 'doughnut',
          data: {
            labels: ['Healthy Leaf', 'Early Blight', 'Late Blight'],
            datasets: [{
              data: [d.healthy_count, d.early_blight_count, d.late_blight_count],
              backgroundColor: ['#059669', '#fb923c', '#ef4444'],
              borderWidth: 2,
              borderColor: '#F4F7F6',
              cutout: '60%'
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
              legend: { display: false },
              tooltip: {
                backgroundColor: 'rgba(15, 17, 23, 0.95)',
                titleColor: '#f1f5f9',
                bodyColor: '#94a3b8',
                borderColor: 'rgba(255,255,255,0.1)',
                borderWidth: 1
              }
            }
          }
        });

        // Custom legend
        const legendEl = document.getElementById('dashDistributionLegend');
        if (legendEl) {
          legendEl.innerHTML = `
            <li><span class="legend-dot" style="background:#059669;"></span> Healthy Leaf - ${d.healthy_count} (${d.distribution.healthy}%)</li>
            <li><span class="legend-dot" style="background:#fb923c;"></span> Early Blight - ${d.early_blight_count} (${d.distribution.early_blight}%)</li>
            <li><span class="legend-dot" style="background:#ef4444;"></span> Late Blight - ${d.late_blight_count} (${d.distribution.late_blight}%)</li>
          `;
        }
      }

      // Monthly Bar Chart
      const monthCtx = document.getElementById('dashMonthlyChart');
      if (monthCtx) {
        this.monthlyChart = new Chart(monthCtx, {
          type: 'bar',
          data: {
            labels: d.monthly_data.map(m => m.month),
            datasets: [{
              label: 'Jumlah Analisis',
              data: d.monthly_data.map(m => m.count),
              backgroundColor: '#059669',
              borderRadius: 6,
              maxBarThickness: 40
            }]
          },
          options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
              legend: { display: true, position: 'top', align: 'end', labels: { usePointStyle: true, pointStyle: 'rect', font: { size: 11 }, color: '#475569' } },
              tooltip: {
                backgroundColor: 'rgba(15, 17, 23, 0.95)',
                titleColor: '#f1f5f9',
                bodyColor: '#94a3b8',
                borderColor: 'rgba(255,255,255,0.1)',
                borderWidth: 1
              }
            },
            scales: {
              y: { beginAtZero: true, grid: { color: 'rgba(5, 150, 105, 0.08)' }, ticks: { font: { size: 11 }, color: '#475569' } },
              x: { grid: { display: false }, ticks: { font: { size: 11 }, color: '#475569' } }
            }
          }
        });
      }
    } catch (err) {
      console.error('Failed to load charts:', err);
    }
  }
};
