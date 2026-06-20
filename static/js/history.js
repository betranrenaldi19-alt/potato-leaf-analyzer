const HistoryPage = {
  currentPage: 1,
  currentFilter: '',
  currentSearch: '',

  render(container) {
    container.innerHTML = `
      <div class="welcome-section">
        <h2 class="welcome-title">Riwayat <span>Analisis</span></h2>
        <p class="welcome-subtitle">Lihat semua riwayat analisis daun kentang</p>
      </div>
      
      <div class="card">
        <div class="card-header">
          <h3 class="card-title"><i data-lucide="history"></i> Semua Riwayat</h3>
        </div>
        <div class="card-body">
          <div class="filter-bar">
            <input type="text" class="form-input search-input" id="historySearch" placeholder="Cari berdasarkan tanggal...">
            <select class="form-select filter-select" id="historyFilter">
              <option value="">Semua Hasil</option>
              <option value="Early Blight">Early Blight</option>
              <option value="Late Blight">Late Blight</option>
              <option value="Healthy">Healthy</option>
            </select>
          </div>
          <div class="table-container">
            <table>
              <thead>
                <tr>
                  <th>No</th>
                  <th>Tanggal</th>
                  <th>Gambar</th>
                  <th>Hasil Prediksi</th>
                  <th>Confidence</th>
                  <th>Aksi</th>
                </tr>
              </thead>
              <tbody id="historyTableBody">
                <tr><td colspan="6" style="text-align:center;color:var(--gray-400);padding:40px;">Memuat data...</td></tr>
              </tbody>
            </table>
          </div>
          <div id="historyPagination" class="pagination"></div>
        </div>
      </div>
    `;

    document.getElementById('historySearch').addEventListener('input', (e) => {
      this.currentSearch = e.target.value;
      this.currentPage = 1;
      this.loadData();
    });
    document.getElementById('historyFilter').addEventListener('change', (e) => {
      this.currentFilter = e.target.value;
      this.currentPage = 1;
      this.loadData();
    });

    this.loadData();
    lucide.createIcons();
  },

  async loadData() {
    try {
      const params = new URLSearchParams({
        page: this.currentPage,
        per_page: 10,
        filter: this.currentFilter,
        search: this.currentSearch
      });
      const result = await API.get(`/api/history?${params}`);
      if (result.success) {
        this.renderTable(result.data);
        this.renderPagination(result.data);
      }
    } catch (err) {
      console.error('Failed to load history:', err);
    }
  },

  renderTable(data) {
    const tbody = document.getElementById('historyTableBody');
    if (data.items.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--gray-400);padding:40px;"><div class="empty-state"><i data-lucide="inbox" style="width:48px;height:48px;"></i><h3>Tidak ada data</h3><p>Belum ada riwayat analisis</p></div></td></tr>';
      lucide.createIcons();
      return;
    }
    const startIdx = (data.page - 1) * data.per_page;
    tbody.innerHTML = data.items.map((item, i) => {
      const predClass = getPredictionClass(item.prediction);
      return `
        <tr>
          <td>${startIdx + i + 1}</td>
          <td>${formatDate(item.created_at)}</td>
          <td><img src="${item.image_url}" class="table-img" alt=""></td>
          <td><span class="badge ${predClass}"><span class="badge-dot ${predClass}"></span> ${item.prediction}</span></td>
          <td>${(item.confidence * 100).toFixed(1)}%</td>
          <td>
            <div style="display:flex;gap:6px;">
              <button class="btn-detail" onclick="HistoryPage.viewDetail(${item.id})"><i data-lucide="eye" style="width:14px;height:14px;"></i> Detail</button>
              <button class="btn-detail" style="color:var(--danger);" onclick="HistoryPage.deleteItem(${item.id})"><i data-lucide="trash-2" style="width:14px;height:14px;"></i></button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
    lucide.createIcons();
  },

  renderPagination(data) {
    const pagination = document.getElementById('historyPagination');
    if (data.total_pages <= 1) {
      pagination.innerHTML = '';
      return;
    }
    let html = '';
    html += `<button ${data.page <= 1 ? 'disabled' : ''} onclick="HistoryPage.goToPage(${data.page - 1})"><i data-lucide="chevron-left" style="width:16px;height:16px;"></i></button>`;
    for (let i = 1; i <= data.total_pages; i++) {
      if (i === 1 || i === data.total_pages || (i >= data.page - 2 && i <= data.page + 2)) {
        html += `<button class="${i === data.page ? 'active' : ''}" onclick="HistoryPage.goToPage(${i})">${i}</button>`;
      } else if (i === data.page - 3 || i === data.page + 3) {
        html += `<span style="padding:0 8px;">...</span>`;
      }
    }
    html += `<button ${data.page >= data.total_pages ? 'disabled' : ''} onclick="HistoryPage.goToPage(${data.page + 1})"><i data-lucide="chevron-right" style="width:16px;height:16px;"></i></button>`;
    pagination.innerHTML = html;
    lucide.createIcons();
  },

  goToPage(page) {
    this.currentPage = page;
    this.loadData();
  },

  async viewDetail(id) {
    try {
      const result = await API.get(`/api/history/${id}`);
      if (result.success) {
        const d = result.data;
        const predClass = getPredictionClass(d.prediction);
        showModal('Detail Analisis', `
          ${d.warning ? `
            <div class="warning-alert" style="background:rgba(251,146,60,0.1);border-left:4px solid var(--warning);padding:12px 16px;border-radius:8px;margin-bottom:20px;display:flex;gap:12px;align-items:flex-start;color:var(--warning);">
              <i data-lucide="alert-triangle" style="width:20px;height:20px;flex-shrink:0;color:var(--warning);"></i>
              <div style="font-size:0.9rem;line-height:1.4;text-align:left;">
                <strong>Peringatan Deteksi:</strong> ${d.warning}
              </div>
            </div>
          ` : ''}
          <div style="text-align:center;margin-bottom:20px;">
            <img src="${d.image_url}" style="max-width:220px;max-height:220px;border-radius:12px;object-fit:cover;border:3px solid var(--primary-200);">
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:20px;">
            <div><strong style="color:var(--gray-500);font-size:0.8rem;">TANGGAL</strong><br><span style="font-size:0.9rem;">${formatDate(d.created_at)}</span></div>
            <div><strong style="color:var(--gray-500);font-size:0.8rem;">FILE</strong><br><span style="font-size:0.9rem;">${d.original_filename}</span></div>
            <div><strong style="color:var(--gray-500);font-size:0.8rem;">PREDIKSI</strong><br><span class="badge ${predClass}" style="margin-top:4px;"><span class="badge-dot ${predClass}"></span> ${d.prediction}</span></div>
            <div><strong style="color:var(--gray-500);font-size:0.8rem;">CONFIDENCE</strong><br><span style="font-size:1.1rem;font-weight:600;">${(d.confidence * 100).toFixed(1)}%</span></div>
          </div>
          <div class="prob-bars">
            <div class="prob-item"><div class="prob-item-header"><span>Early Blight</span><span>${(d.probabilities.early_blight * 100).toFixed(1)}%</span></div><div class="prob-bar"><div class="prob-fill" style="width:${d.probabilities.early_blight * 100}%;background:var(--warning);"></div></div></div>
            <div class="prob-item"><div class="prob-item-header"><span>Healthy</span><span>${(d.probabilities.healthy * 100).toFixed(1)}%</span></div><div class="prob-bar"><div class="prob-fill" style="width:${d.probabilities.healthy * 100}%;background:var(--success);"></div></div></div>
            <div class="prob-item"><div class="prob-item-header"><span>Late Blight</span><span>${(d.probabilities.late_blight * 100).toFixed(1)}%</span></div><div class="prob-bar"><div class="prob-fill" style="width:${d.probabilities.late_blight * 100}%;background:var(--danger);"></div></div></div>
          </div>
          ${d.description ? `<div class="disease-info" style="margin-top:20px;"><h4><i data-lucide="info" style="width:16px;height:16px;display:inline;"></i> Tentang Penyakit</h4><p>${d.description}</p></div>` : ''}
          ${d.treatment ? `<div class="disease-info" style="margin-top:12px;"><h4><i data-lucide="stethoscope" style="width:16px;height:16px;display:inline;"></i> Rekomendasi Penanganan</h4><p>${d.treatment}</p></div>` : ''}
        `);
      }
    } catch (err) {
      showToast('Gagal memuat detail', 'error');
    }
  },

  async deleteItem(id) {
    if (!confirm('Apakah Anda yakin ingin menghapus data ini?')) return;
    try {
      const result = await API.delete(`/api/history/${id}`);
      if (result.success) {
        showToast('Data berhasil dihapus', 'success');
        this.loadData();
      } else {
        showToast('Gagal menghapus data', 'error');
      }
    } catch (err) {
      showToast('Terjadi kesalahan', 'error');
    }
  }
};
