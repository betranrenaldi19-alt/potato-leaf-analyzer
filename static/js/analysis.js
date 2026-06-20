const AnalysisPage = {
  selectedFile: null,
  
  render(container) {
    container.innerHTML = `
      <div class="welcome-section">
        <h2 class="welcome-title">Analisis <span>Daun Kentang</span></h2>
        <p class="welcome-subtitle">Upload gambar daun kentang untuk mendeteksi penyakit</p>
      </div>
      
      <div class="analysis-grid">
        <div class="card">
          <div class="card-header">
            <h3 class="card-title"><i data-lucide="cloud-upload"></i> Upload Gambar</h3>
          </div>
          <div class="card-body">
            <div class="upload-zone" id="analysisUploadZone">
              <div class="upload-icon"><i data-lucide="upload"></i></div>
              <p class="upload-text">Drag & drop gambar di sini</p>
              <p class="upload-hint">atau klik untuk memilih file</p>
              <p class="upload-formats">Format: JPG, PNG, JPEG • Maks. 10MB</p>
              <input type="file" id="analysisFileInput" accept="image/*" hidden>
            </div>
            <img id="analysisPreview" class="upload-preview" style="display:none;max-width:100%;max-height:300px;margin:16px auto;border-radius:12px;">
            <div style="display:flex;gap:12px;margin-top:16px;" id="analysisActions" style="display:none;">
              <button class="btn btn-primary" id="analysisAnalyzeBtn" style="display:none;"><i data-lucide="scan-search"></i> Analisis Sekarang</button>
              <button class="btn btn-secondary" id="analysisResetBtn" style="display:none;"><i data-lucide="refresh-cw"></i> Upload Ulang</button>
            </div>
          </div>
        </div>
        
        <div class="card">
          <div class="card-header">
            <h3 class="card-title"><i data-lucide="activity"></i> Hasil Analisis</h3>
          </div>
          <div class="card-body" id="analysisResult">
            <div class="empty-state">
              <i data-lucide="image" style="width:64px;height:64px;"></i>
              <h3>Belum ada analisis</h3>
              <p>Upload gambar daun kentang untuk memulai analisis</p>
            </div>
          </div>
        </div>
      </div>
    `;
    
    this.setupUpload();
    lucide.createIcons();
  },

  setupUpload() {
    const zone = document.getElementById('analysisUploadZone');
    const fileInput = document.getElementById('analysisFileInput');
    const preview = document.getElementById('analysisPreview');
    const analyzeBtn = document.getElementById('analysisAnalyzeBtn');
    const resetBtn = document.getElementById('analysisResetBtn');

    zone.addEventListener('click', () => fileInput.click());
    zone.addEventListener('dragover', (e) => { e.preventDefault(); zone.classList.add('drag-over'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
    zone.addEventListener('drop', (e) => {
      e.preventDefault();
      zone.classList.remove('drag-over');
      if (e.dataTransfer.files.length) this.handleFile(e.dataTransfer.files[0]);
    });
    fileInput.addEventListener('change', (e) => {
      if (e.target.files.length) this.handleFile(e.target.files[0]);
    });

    analyzeBtn.addEventListener('click', () => this.analyze());
    resetBtn.addEventListener('click', () => {
      this.selectedFile = null;
      preview.style.display = 'none';
      analyzeBtn.style.display = 'none';
      resetBtn.style.display = 'none';
      zone.style.display = 'block';
      document.getElementById('analysisResult').innerHTML = `
        <div class="empty-state">
          <i data-lucide="image" style="width:64px;height:64px;"></i>
          <h3>Belum ada analisis</h3>
          <p>Upload gambar daun kentang untuk memulai analisis</p>
        </div>
      `;
      lucide.createIcons();
    });
  },

  handleFile(file) {
    if (!file.type.startsWith('image/')) {
      showToast('File harus berupa gambar!', 'error');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      showToast('Ukuran file maksimal 10MB!', 'error');
      return;
    }
    this.selectedFile = file;
    const reader = new FileReader();
    reader.onload = (e) => {
      const preview = document.getElementById('analysisPreview');
      preview.src = e.target.result;
      preview.style.display = 'block';
      document.getElementById('analysisUploadZone').style.display = 'none';
      document.getElementById('analysisAnalyzeBtn').style.display = 'inline-flex';
      document.getElementById('analysisResetBtn').style.display = 'inline-flex';
    };
    reader.readAsDataURL(file);
  },

  async analyze() {
    if (!this.selectedFile) return;
    showLoading();
    try {
      const formData = new FormData();
      formData.append('file', this.selectedFile);
      const result = await API.post('/api/predict', formData);
      hideLoading();
      if (result.success) {
        showToast('Analisis berhasil!', 'success');
        this.showResult(result.data);
      } else {
        showToast(result.error || 'Gagal menganalisis', 'error');
      }
    } catch (err) {
      hideLoading();
      showToast('Terjadi kesalahan: ' + err.message, 'error');
    }
  },

  async showResult(data) {
    const predClass = getPredictionClass(data.prediction);
    // Fetch detail for description and treatment
    let description = '', treatment = '';
    try {
      const detail = await API.get(`/api/history/${data.id}`);
      if (detail.success) {
        description = detail.data.description || '';
        treatment = detail.data.treatment || '';
      }
    } catch(e) {}

    const resultEl = document.getElementById('analysisResult');
    resultEl.innerHTML = `
      ${data.warning ? `
        <div class="warning-alert" style="background:rgba(251,146,60,0.1);border-left:4px solid var(--warning);padding:12px 16px;border-radius:8px;margin-bottom:20px;display:flex;gap:12px;align-items:flex-start;color:var(--warning);">
          <i data-lucide="alert-triangle" style="width:20px;height:20px;flex-shrink:0;color:var(--warning);"></i>
          <div style="font-size:0.9rem;line-height:1.4;text-align:left;">
            <strong>Peringatan Deteksi:</strong> ${data.warning}
          </div>
        </div>
      ` : ''}
      <div class="prediction-result">
        <img src="${data.image_url}" class="prediction-image" style="max-width:180px;max-height:180px;" alt="Hasil">
        <div style="margin-top:16px;">
          <span class="prediction-label ${predClass}" style="font-size:1rem;padding:8px 20px;">
            <span class="badge-dot ${predClass}"></span>
            ${data.prediction}
          </span>
        </div>
        <p class="confidence-text" style="margin-top:12px;font-size:0.95rem;">
          Confidence: <strong>${(data.confidence * 100).toFixed(1)}%</strong>
        </p>
      </div>
      
      <div class="prob-bars" style="margin-top:20px;">
        <div class="prob-item"><div class="prob-item-header"><span>Early Blight</span><span>${(data.probabilities.early_blight * 100).toFixed(1)}%</span></div><div class="prob-bar"><div class="prob-fill" style="width:${data.probabilities.early_blight * 100}%;background:var(--warning);"></div></div></div>
        <div class="prob-item"><div class="prob-item-header"><span>Healthy</span><span>${(data.probabilities.healthy * 100).toFixed(1)}%</span></div><div class="prob-bar"><div class="prob-fill" style="width:${data.probabilities.healthy * 100}%;background:var(--success);"></div></div></div>
        <div class="prob-item"><div class="prob-item-header"><span>Late Blight</span><span>${(data.probabilities.late_blight * 100).toFixed(1)}%</span></div><div class="prob-bar"><div class="prob-fill" style="width:${data.probabilities.late_blight * 100}%;background:var(--danger);"></div></div></div>
      </div>
      
      ${description ? `<div class="disease-info"><h4>Tentang Penyakit</h4><p>${description}</p></div>` : ''}
      ${treatment ? `<div class="disease-info" style="margin-top:12px;"><h4>Rekomendasi Penanganan</h4><p>${treatment}</p></div>` : ''}
    `;
    lucide.createIcons();
  }
};
