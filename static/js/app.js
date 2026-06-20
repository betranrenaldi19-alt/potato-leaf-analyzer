const App = {
  currentPage: 'dashboard',
  authenticated: false,
  username: '',
  
  async init() {
    this.setupMobileMenu();
    this.setupDate();
    this.setupAuthListeners();
    
    // Check initial authentication status
    await this.checkAuthStatus();
  },

  async checkAuthStatus() {
    try {
      // Check if this tab session has an active login state
      const hasSession = sessionStorage.getItem('isLoggedIn') === 'true';
      if (!hasSession) {
        // Clear any residual backend session
        await API.postJson('/api/logout', {});
        this.authenticated = false;
        this.username = '';
        this.showLogin();
        return;
      }

      const res = await API.get('/api/auth/status');
      if (res.success && res.data.authenticated) {
        this.authenticated = true;
        this.username = res.data.username;
        this.showApp();
      } else {
        this.authenticated = false;
        this.username = '';
        sessionStorage.removeItem('isLoggedIn');
        this.showLogin();
      }
    } catch (err) {
      console.error('Auth status check failed:', err);
      sessionStorage.removeItem('isLoggedIn');
      this.showLogin();
    }
  },

  showLogin() {
    document.getElementById('appContainer').classList.add('d-none');
    document.getElementById('loginOverlay').classList.remove('d-none');
    lucide.createIcons();
  },

  showApp() {
    document.getElementById('loginOverlay').classList.add('d-none');
    const appContainer = document.getElementById('appContainer');
    appContainer.classList.remove('d-none');
    
    // Update username inside header if element exists
    const nameEl = document.querySelector('.header-user .user-name');
    if (nameEl && this.username) {
      nameEl.textContent = this.username;
    }
    
    this.setupRouter();
    this.navigateTo(window.location.hash.slice(1) || 'dashboard');
    lucide.createIcons();
  },

  setupAuthListeners() {
    // Form Login Submit
    const loginForm = document.getElementById('loginForm');
    if (loginForm) {
      loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const usernameInput = document.getElementById('loginUsername').value;
        const passwordInput = document.getElementById('loginPassword').value;
        
        showLoading();
        try {
          const res = await API.postJson('/api/login', {
            username: usernameInput,
            password: passwordInput
          });
          hideLoading();
          
          if (res.success) {
            showToast('Login berhasil!', 'success');
            loginForm.reset();
            this.authenticated = true;
            this.username = res.data.username;
            sessionStorage.setItem('isLoggedIn', 'true');
            this.showApp();
          } else {
            showToast(res.message || 'Username atau password salah', 'error');
          }
        } catch (err) {
          hideLoading();
          showToast('Koneksi server gagal', 'error');
        }
      });
    }

    // Toggle Password Visibility
    const toggleBtn = document.getElementById('togglePasswordBtn');
    const passInput = document.getElementById('loginPassword');
    if (toggleBtn && passInput) {
      toggleBtn.addEventListener('click', () => {
        const type = passInput.getAttribute('type') === 'password' ? 'text' : 'password';
        passInput.setAttribute('type', type);
        
        // Toggle icon inside button
        const icon = toggleBtn.querySelector('i');
        if (icon) {
          icon.setAttribute('data-lucide', type === 'password' ? 'eye' : 'eye-off');
          lucide.createIcons();
        }
      });
    }

    // Logout Button Click
    const logoutBtn = document.getElementById('btnLogout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', async () => {
        showLoading();
        try {
          const res = await API.postJson('/api/logout', {});
          hideLoading();
          if (res.success) {
            showToast('Logout berhasil!', 'success');
            this.authenticated = false;
            this.username = '';
            sessionStorage.removeItem('isLoggedIn');
            window.location.hash = '';
            this.showLogin();
          }
        } catch (err) {
          hideLoading();
          showToast('Gagal logout', 'error');
        }
      });
    }
  },

  setupRouter() {
    // Prevent multiple listeners
    if (this.routerSetup) return;
    window.addEventListener('hashchange', () => {
      if (this.authenticated) {
        const page = window.location.hash.slice(1) || 'dashboard';
        this.navigateTo(page);
      }
    });
    this.routerSetup = true;
  },

  setupMobileMenu() {
    // Toggle sidebar on mobile
    const menuToggle = document.getElementById('menuToggle');
    const sidebar = document.getElementById('sidebar');
    if (menuToggle && sidebar) {
      menuToggle.addEventListener('click', () => sidebar.classList.toggle('active'));
    }
    // Close sidebar when clicking nav item on mobile
    document.querySelectorAll('.nav-item').forEach(item => {
      item.addEventListener('click', () => {
        if (window.innerWidth <= 768 && sidebar) sidebar.classList.remove('active');
      });
    });
  },

  setupDate() {
    const headerDate = document.getElementById('headerDate');
    if (!headerDate) return;
    const now = new Date();
    const options = { day: 'numeric', month: 'long', year: 'numeric' };
    const dayNames = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
    headerDate.querySelector('.date-main').textContent = now.toLocaleDateString('id-ID', options);
    headerDate.querySelector('.date-sub').textContent = `${dayNames[now.getDay()]}, ${now.toLocaleTimeString('id-ID', {hour: '2-digit', minute: '2-digit'})} WIB`;
  },

  navigateTo(page) {
    const validPages = ['dashboard', 'analysis', 'history', 'statistics', 'dataset', 'settings'];
    if (!validPages.includes(page)) page = 'dashboard';
    
    this.currentPage = page;
    window.location.hash = page;
    
    // Update active nav item
    document.querySelectorAll('.nav-item').forEach(item => {
      item.classList.toggle('active', item.dataset.page === page);
    });
    
    // Update page title
    const titles = {
      dashboard: 'Dashboard', analysis: 'Analisis', history: 'Riwayat',
      statistics: 'Statistik', dataset: 'Dataset', settings: 'Pengaturan'
    };
    const titleEl = document.getElementById('pageTitle');
    if (titleEl) titleEl.textContent = titles[page];
    
    // Render page
    const pageContent = document.getElementById('pageContent');
    if (pageContent) {
      pageContent.innerHTML = '';
      pageContent.className = 'page-content page-enter';
      
      switch(page) {
        case 'dashboard': DashboardPage.render(pageContent); break;
        case 'analysis': AnalysisPage.render(pageContent); break;
        case 'history': HistoryPage.render(pageContent); break;
        case 'statistics': StatisticsPage.render(pageContent); break;
        case 'dataset': DatasetPage.render(pageContent); break;
        case 'settings': SettingsPage.render(pageContent); break;
      }
    }
    
    lucide.createIcons();
  }
};

// Utility functions
const API = {
  async get(url) {
    const res = await fetch(url);
    return res.json();
  },
  async post(url, data) {
    const res = await fetch(url, { method: 'POST', body: data });
    return res.json();
  },
  async postJson(url, data) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.json();
  },
  async put(url, data) {
    const res = await fetch(url, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.json();
  },
  async delete(url) {
    const res = await fetch(url, { method: 'DELETE' });
    return res.json();
  }
};

function showToast(message, type = 'success') {
  const container = document.getElementById('toastContainer');
  const icons = {
    success: 'check-circle', error: 'alert-circle', 
    warning: 'alert-triangle', info: 'info'
  };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <i data-lucide="${icons[type]}" class="toast-icon"></i>
    <span class="toast-message">${message}</span>
    <button class="toast-close" onclick="this.parentElement.remove()">
      <i data-lucide="x"></i>
    </button>
  `;
  container.appendChild(toast);
  lucide.createIcons();
  setTimeout(() => toast.remove(), 4000);
}

function showModal(title, bodyHTML) {
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('modalBody').innerHTML = bodyHTML;
  document.getElementById('modalOverlay').classList.add('active');
  lucide.createIcons();
}

function closeModal() {
  document.getElementById('modalOverlay').classList.remove('active');
}

function showLoading() {
  document.getElementById('loadingOverlay').classList.add('active');
}

function hideLoading() {
  document.getElementById('loadingOverlay').classList.remove('active');
}

function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' }) + ' ' + 
         d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

function getPredictionClass(prediction) {
  return prediction.toLowerCase().replace(/\s+/g, '-');
}

// Setup modal close
document.getElementById('modalClose').addEventListener('click', closeModal);
document.getElementById('modalOverlay').addEventListener('click', (e) => {
  if (e.target === e.currentTarget) closeModal();
});

// Init app when DOM is ready
document.addEventListener('DOMContentLoaded', () => App.init());
