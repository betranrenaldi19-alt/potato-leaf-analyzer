const SettingsPage = {
  async render(container) {
    container.innerHTML = `
      <div class="welcome-section">
        <h2 class="welcome-title">Pengaturan <span>Sistem</span></h2>
        <p class="welcome-subtitle">Konfigurasi dan preferensi sistem deteksi</p>
      </div>
      
      <div class="dashboard-grid">
        <!-- Left Column -->
        <div>
          <!-- Model Settings -->
          <div class="card">
            <div class="card-header">
              <h3 class="card-title"><i data-lucide="sliders"></i> Pengaturan Model</h3>
            </div>
            <div class="card-body">
              <form id="settingsForm">
                <div class="form-group">
                  <label class="form-label" for="confidenceThreshold">
                    <i data-lucide="target" style="width:16px;height:16px;display:inline;"></i>
                    Confidence Threshold
                  </label>
                  <p class="form-hint">Batas minimum confidence untuk prediksi yang valid (0.0 - 1.0)</p>
                  <div style="display:flex;align-items:center;gap:12px;">
                    <input type="range" id="confidenceRange" class="form-range" min="0" max="100" value="50" style="flex:1;">
                    <input type="number" id="confidenceThreshold" class="form-input" style="width:100px;" step="0.01" min="0" max="1" value="0.5">
                  </div>
                </div>
                
                <div class="form-group" style="margin-top:24px;">
                  <label class="form-label" for="modelName">
                    <i data-lucide="cpu" style="width:16px;height:16px;display:inline;"></i>
                    Model yang Digunakan
                  </label>
                  <p class="form-hint">Pilih model deep learning untuk prediksi</p>
                  <select id="modelName" class="form-select">
                    <option value="MobileNetV2">MobileNetV2</option>
                    <option value="ResNet50">ResNet50</option>
                    <option value="InceptionV3">InceptionV3</option>
                    <option value="EfficientNetB0">EfficientNetB0</option>
                  </select>
                </div>
                
                <div style="display:flex;gap:12px;margin-top:32px;">
                  <button type="submit" class="btn btn-primary" id="saveSettingsBtn">
                    <i data-lucide="save"></i> Simpan Pengaturan
                  </button>
                  <button type="button" class="btn btn-secondary" id="resetSettingsBtn">
                    <i data-lucide="rotate-ccw"></i> Reset Default
                  </button>
                </div>
              </form>
            </div>
          </div>

          <!-- Account Settings -->
          <div class="card" style="margin-top:20px;">
            <div class="card-header">
              <h3 class="card-title"><i data-lucide="user-cog"></i> Pengaturan Akun</h3>
            </div>
            <div class="card-body">
              <form id="accountForm">
                <div class="form-group">
                  <label class="form-label" for="accountUsername">
                    <i data-lucide="user" style="width:16px;height:16px;display:inline;"></i>
                    Username Baru
                  </label>
                  <input type="text" id="accountUsername" class="form-input" required placeholder="Masukkan username baru" autocomplete="username">
                </div>
                <div class="form-group" style="margin-top:16px;">
                  <label class="form-label" for="accountNewPassword">
                    <i data-lucide="key-round" style="width:16px;height:16px;display:inline;"></i>
                    Password Baru (Opsional)
                  </label>
                  <p class="form-hint">Biarkan kosong jika tidak ingin mengubah password</p>
                  <input type="password" id="accountNewPassword" class="form-input" placeholder="Masukkan password baru" autocomplete="new-password">
                </div>
                <div class="form-group" style="margin-top:16px;">
                  <label class="form-label" for="accountCurrentPassword">
                    <i data-lucide="lock" style="width:16px;height:16px;display:inline;"></i>
                    Password Saat Ini
                  </label>
                  <p class="form-hint">Masukkan password saat ini untuk memverifikasi perubahan</p>
                  <input type="password" id="accountCurrentPassword" class="form-input" required placeholder="Masukkan password saat ini" autocomplete="current-password">
                </div>
                <div style="margin-top:24px;">
                  <button type="submit" class="btn btn-primary" id="saveAccountBtn">
                    <i data-lucide="save"></i> Simpan Perubahan Akun
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
        
        <!-- System Info -->
        <div>
          <div class="card">
            <div class="card-header">
              <h3 class="card-title"><i data-lucide="info"></i> Informasi Sistem</h3>
            </div>
            <div class="card-body">
              <div class="info-grid">
                <div class="info-item">
                  <div class="info-label">Versi Aplikasi</div>
                  <div class="info-value">1.0.0</div>
                </div>
                <div class="info-item">
                  <div class="info-label">Backend</div>
                  <div class="info-value">Flask + TensorFlow</div>
                </div>
                <div class="info-item">
                  <div class="info-label">Frontend</div>
                  <div class="info-value">Vanilla JS SPA</div>
                </div>
                <div class="info-item">
                  <div class="info-label">Database</div>
                  <div class="info-value">SQLite</div>
                </div>
              </div>
            </div>
          </div>
          
          <!-- Current Settings Display -->
          <div class="card" style="margin-top:20px;">
            <div class="card-header">
              <h3 class="card-title"><i data-lucide="settings"></i> Pengaturan Saat Ini</h3>
            </div>
            <div class="card-body" id="currentSettingsDisplay">
              <div style="text-align:center;padding:20px;color:var(--gray-400);">
                <i data-lucide="loader" style="width:32px;height:32px;"></i>
                <p style="margin-top:8px;">Memuat pengaturan...</p>
              </div>
            </div>
          </div>
          
          <!-- Quick Actions -->
          <div class="card" style="margin-top:20px;">
            <div class="card-header">
              <h3 class="card-title"><i data-lucide="zap"></i> Aksi Cepat</h3>
            </div>
            <div class="card-body">
              <div style="display:flex;flex-direction:column;gap:12px;">
                <button class="btn btn-secondary" style="width:100%;justify-content:flex-start;" onclick="App.navigateTo('analysis')">
                  <i data-lucide="scan-search"></i> Mulai Analisis Baru
                </button>
                <button class="btn btn-secondary" style="width:100%;justify-content:flex-start;" onclick="StatisticsPage.exportCSV()">
                  <i data-lucide="download"></i> Export Data CSV
                </button>
                <button class="btn btn-secondary" style="width:100%;justify-content:flex-start;" onclick="App.navigateTo('history')">
                  <i data-lucide="history"></i> Lihat Riwayat
                </button>
                <button class="btn btn-secondary" style="width:100%;justify-content:flex-start;color:var(--danger);border-color:rgba(239,68,68,0.2);" onclick="SettingsPage.resetAllHistory()">
                  <i data-lucide="trash-2" style="color:var(--danger);"></i> Reset Total Analisis
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    this.setupForm();
    this.loadSettings();
    lucide.createIcons();
  },

  setupForm() {
    const form = document.getElementById('settingsForm');
    const rangeInput = document.getElementById('confidenceRange');
    const numberInput = document.getElementById('confidenceThreshold');

    // Sync range and number inputs
    rangeInput.addEventListener('input', () => {
      numberInput.value = (rangeInput.value / 100).toFixed(2);
    });
    numberInput.addEventListener('input', () => {
      rangeInput.value = Math.round(numberInput.value * 100);
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      this.saveSettings();
    });

    document.getElementById('resetSettingsBtn').addEventListener('click', () => {
      numberInput.value = '0.50';
      rangeInput.value = '50';
      document.getElementById('modelName').value = 'MobileNetV2';
      showToast('Pengaturan direset ke default', 'info');
    });

    // Account Form Submit Listener
    const accountForm = document.getElementById('accountForm');
    if (accountForm) {
      accountForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const usernameVal = document.getElementById('accountUsername').value;
        const newPasswordVal = document.getElementById('accountNewPassword').value;
        const currentPasswordVal = document.getElementById('accountCurrentPassword').value;
        
        showLoading();
        try {
          const result = await API.put('/api/settings/profile', {
            username: usernameVal,
            new_password: newPasswordVal,
            current_password: currentPasswordVal
          });
          hideLoading();
          if (result.success) {
            showToast('Akun berhasil diperbarui!', 'success');
            App.username = result.data.username;
            
            // Update UI usernames
            const nameEl = document.querySelector('.header-user .user-name');
            if (nameEl) nameEl.textContent = App.username;
            
            // Clear inputs
            document.getElementById('accountNewPassword').value = '';
            document.getElementById('accountCurrentPassword').value = '';
          } else {
            showToast(result.message || 'Gagal memperbarui akun', 'error');
          }
        } catch (err) {
          hideLoading();
          showToast('Terjadi kesalahan: ' + err.message, 'error');
        }
      });
    }
  },

  async loadSettings() {
    // Prefill account username field
    const accountUserField = document.getElementById('accountUsername');
    if (accountUserField) {
      accountUserField.value = App.username || 'admin';
    }

    try {
      const result = await API.get('/api/settings');
      if (result.success) {
        const d = result.data;
        document.getElementById('confidenceThreshold').value = d.confidence_threshold;
        document.getElementById('confidenceRange').value = Math.round(d.confidence_threshold * 100);
        document.getElementById('modelName').value = d.model_name;

        // Update current settings display
        this.updateSettingsDisplay(d);
      }
    } catch (err) {
      console.error('Failed to load settings:', err);
      showToast('Gagal memuat pengaturan', 'error');
    }
  },

  updateSettingsDisplay(data) {
    const display = document.getElementById('currentSettingsDisplay');
    display.innerHTML = `
      <div class="info-grid">
        <div class="info-item">
          <div class="info-label">Confidence Threshold</div>
          <div class="info-value">
            <span style="font-size:1.2rem;font-weight:700;color:var(--primary-400);">${(data.confidence_threshold * 100).toFixed(0)}%</span>
          </div>
        </div>
        <div class="info-item">
          <div class="info-label">Model Aktif</div>
          <div class="info-value">
            <span class="badge" style="background:var(--primary-100);color:var(--primary-400);padding:4px 12px;border-radius:20px;font-size:0.85rem;">${data.model_name}</span>
          </div>
        </div>
      </div>
    `;
  },

  async saveSettings() {
    const confidenceThreshold = parseFloat(document.getElementById('confidenceThreshold').value);
    const modelName = document.getElementById('modelName').value;

    if (isNaN(confidenceThreshold) || confidenceThreshold < 0 || confidenceThreshold > 1) {
      showToast('Confidence threshold harus antara 0 dan 1', 'error');
      return;
    }

    showLoading();
    try {
      const result = await API.put('/api/settings', {
        confidence_threshold: confidenceThreshold,
        model_name: modelName
      });
      hideLoading();
      if (result.success) {
        showToast('Pengaturan berhasil disimpan!', 'success');
        this.updateSettingsDisplay(result.data);
      } else {
        showToast(result.error || 'Gagal menyimpan pengaturan', 'error');
      }
    } catch (err) {
      hideLoading();
      showToast('Terjadi kesalahan: ' + err.message, 'error');
    }
  },

  async resetAllHistory() {
    if (!confirm('Apakah Anda yakin ingin menghapus dan mereset total seluruh data analisis? Tindakan ini akan menghapus semua riwayat dan gambar di server secara permanen!')) return;
    
    showLoading();
    try {
      const result = await API.postJson('/api/history/reset', {});
      hideLoading();
      if (result.success) {
        showToast('Semua data analisis berhasil direset!', 'success');
        this.loadSettings();
      } else {
        showToast(result.message || 'Gagal mereset data', 'error');
      }
    } catch (err) {
      hideLoading();
      showToast('Terjadi kesalahan: ' + err.message, 'error');
    }
  }
};
