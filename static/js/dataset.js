const DatasetPage = {
  async render(container) {
    container.innerHTML = `
      <div class="welcome-section">
        <h2 class="welcome-title">Informasi <span>Dataset</span></h2>
        <p class="welcome-subtitle">Detail dataset dan model yang digunakan untuk deteksi penyakit</p>
      </div>
      
      <div id="datasetContent">
        <div class="stats-grid">
          <div class="stat-card"><div class="stat-content"><span class="stat-label">Memuat data...</span></div></div>
          <div class="stat-card"><div class="stat-content"><span class="stat-label">Memuat data...</span></div></div>
          <div class="stat-card"><div class="stat-content"><span class="stat-label">Memuat data...</span></div></div>
        </div>
      </div>
    `;

    this.loadData();
    lucide.createIcons();
  },

  async loadData() {
    try {
      const result = await API.get('/api/dataset');
      if (!result.success) return;
      const d = result.data;

      const contentEl = document.getElementById('datasetContent');
      contentEl.innerHTML = `
        <!-- Dataset Overview Stats -->
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-icon total"><i data-lucide="database"></i></div>
            <div class="stat-content">
              <div class="stat-value">${d.total_images.toLocaleString()}</div>
              <div class="stat-label">Total Gambar</div>
              <div class="stat-sublabel">Dalam dataset</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon" style="background:rgba(16,185,129,0.15);color:var(--success);">
              <i data-lucide="layers"></i>
            </div>
            <div class="stat-content">
              <div class="stat-value">${d.classes.length}</div>
              <div class="stat-label">Kelas</div>
              <div class="stat-sublabel">Kategori deteksi</div>
            </div>
          </div>
          <div class="stat-card">
            <div class="stat-icon" style="background:rgba(59,130,246,0.15);color:var(--info);">
              <i data-lucide="award"></i>
            </div>
            <div class="stat-content">
              <div class="stat-value">${d.model_info.accuracy}%</div>
              <div class="stat-label">Akurasi</div>
              <div class="stat-sublabel">Model ${d.model_info.name}</div>
            </div>
          </div>
        </div>
        
        <div class="dashboard-grid" style="margin-top:20px;">
          <!-- Class Distribution -->
          <div class="card">
            <div class="card-header">
              <h3 class="card-title"><i data-lucide="bar-chart-2"></i> Distribusi Kelas Dataset</h3>
            </div>
            <div class="card-body">
              <div class="chart-container" style="max-height:300px;">
                <canvas id="datasetClassChart"></canvas>
              </div>
              <div style="margin-top:20px;">
                ${d.classes.map(cls => `
                  <div style="display:flex;align-items:center;justify-content:space-between;padding:12px 0;border-bottom:1px solid var(--gray-100);">
                    <div style="display:flex;align-items:center;gap:10px;">
                      <span style="width:12px;height:12px;border-radius:50%;background:${cls.color};display:inline-block;"></span>
                      <span style="font-weight:500;">${cls.name}</span>
                    </div>
                    <div style="display:flex;align-items:center;gap:16px;">
                      <span style="color:var(--gray-500);font-size:0.85rem;">${cls.count.toLocaleString()} gambar</span>
                      <span style="font-weight:600;color:var(--gray-800);">${((cls.count / d.total_images) * 100).toFixed(1)}%</span>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>
          
          <!-- Model Information -->
          <div>
            <div class="card">
              <div class="card-header">
                <h3 class="card-title"><i data-lucide="cpu"></i> Informasi Model</h3>
              </div>
              <div class="card-body">
                <div class="info-grid">
                  <div class="info-item">
                    <div class="info-label">Nama Model</div>
                    <div class="info-value">${d.model_info.name}</div>
                  </div>
                  <div class="info-item">
                    <div class="info-label">Framework</div>
                    <div class="info-value">${d.model_info.framework}</div>
                  </div>
                  <div class="info-item">
                    <div class="info-label">Input Size</div>
                    <div class="info-value">${d.model_info.input_size}</div>
                  </div>
                  <div class="info-item">
                    <div class="info-label">Total Parameter</div>
                    <div class="info-value">${d.model_info.total_params}</div>
                  </div>
                  <div class="info-item">
                    <div class="info-label">Akurasi</div>
                    <div class="info-value">${d.model_info.accuracy}%</div>
                  </div>
                  <div class="info-item">
                    <div class="info-label">Training Epochs</div>
                    <div class="info-value">${d.model_info.training_epochs}</div>
                  </div>
                </div>
              </div>
            </div>
            
            <!-- Augmentation Techniques -->
            <div class="card" style="margin-top:20px;">
              <div class="card-header">
                <h3 class="card-title"><i data-lucide="wand-2"></i> Teknik Augmentasi</h3>
              </div>
              <div class="card-body">
                <p style="color:var(--gray-500);font-size:0.85rem;margin-bottom:16px;">Teknik augmentasi data yang digunakan saat pelatihan model:</p>
                <div class="augmentation-list">
                  ${d.augmentation.map(aug => `
                    <div class="augmentation-item">
                      <i data-lucide="check-circle" style="width:16px;height:16px;color:var(--success);flex-shrink:0;"></i>
                      <span>${aug}</span>
                    </div>
                  `).join('')}
                </div>
              </div>
            </div>
          </div>
        </div>
      `;

      lucide.createIcons();
      this.renderClassChart(d);
    } catch (err) {
      console.error('Failed to load dataset info:', err);
      showToast('Gagal memuat data dataset', 'error');
    }
  },

  classChart: null,

  renderClassChart(data) {
    if (this.classChart) this.classChart.destroy();

    const ctx = document.getElementById('datasetClassChart');
    if (!ctx) return;

    this.classChart = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: data.classes.map(c => c.name),
        datasets: [{
          label: 'Jumlah Gambar',
          data: data.classes.map(c => c.count),
          backgroundColor: data.classes.map(c => c.color),
          borderRadius: 8,
          maxBarThickness: 80
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        indexAxis: 'y',
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: 'rgba(15,17,23,0.95)',
            titleColor: '#f1f5f9',
            bodyColor: '#94a3b8',
            borderColor: 'rgba(255,255,255,0.1)',
            borderWidth: 1,
            callbacks: {
              label: function(context) {
                const total = data.total_images;
                const pct = ((context.raw / total) * 100).toFixed(1);
                return `${context.raw.toLocaleString()} gambar (${pct}%)`;
              }
            }
          }
        },
        scales: {
          x: {
            beginAtZero: true,
            grid: { color: 'rgba(255,255,255,0.06)' },
            ticks: { color: '#94a3b8', font: { size: 11 } }
          },
          y: {
            grid: { display: false },
            ticks: { color: '#94a3b8', font: { size: 12, weight: '500' } }
          }
        }
      }
    });
  }
};
