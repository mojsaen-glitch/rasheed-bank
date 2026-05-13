// ============================================================
// لوحة تحكم مصرف الرشيد - الملف الرئيسي
// ============================================================

const API_BASE = window.location.hostname === 'localhost' 
  ? 'http://localhost:3000/api/v1' : '/api/v1';

// ============================================================
// Auth
// ============================================================
function getToken() { return localStorage.getItem('admin_token'); }
function getUser() {
  try { return JSON.parse(localStorage.getItem('admin_user') || '{}'); }
  catch { return {}; }
}
function checkAuth() {
  if (!getToken()) {
    window.location.href = 'index.html';
    return false;
  }
  return true;
}
function logout() {
  localStorage.removeItem('admin_token');
  localStorage.removeItem('admin_user');
  window.location.href = 'index.html';
}

// ============================================================
// API Client
// ============================================================
const api = {
  async request(endpoint, options = {}) {
    const token = getToken();
    try {
      const res = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {}),
          ...(options.headers || {}),
        },
      });
      const data = await res.json();
      if (res.status === 401) {
        logout();
        throw new Error('انتهت صلاحية الجلسة');
      }
      if (!data.success) throw new Error(data.error?.message || 'حدث خطأ');
      return data;
    } catch (err) {
      console.error('API Error:', err);
      throw err;
    }
  },
  get(endpoint) { return this.request(endpoint); },
  post(endpoint, body) { return this.request(endpoint, { method: 'POST', body: JSON.stringify(body) }); },
  put(endpoint, body) { return this.request(endpoint, { method: 'PUT', body: JSON.stringify(body) }); },
  patch(endpoint, body) { return this.request(endpoint, { method: 'PATCH', body: JSON.stringify(body) }); },
  delete(endpoint) { return this.request(endpoint, { method: 'DELETE' }); },
  async upload(endpoint, file) {
    const token = getToken();
    const form = new FormData();
    form.append('file', file);
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}` },
      body: form,
    });
    return res.json();
  },
};

// ============================================================
// Utilities
// ============================================================
function formatDate(date) {
  if (!date) return '-';
  return new Date(date).toLocaleDateString('ar-IQ', { year: 'numeric', month: 'short', day: 'numeric' });
}
function formatDateTime(date) {
  if (!date) return '-';
  return new Date(date).toLocaleString('ar-IQ', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}
function formatNumber(num) {
  return new Intl.NumberFormat('ar-IQ').format(num);
}
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ============================================================
// Toast
// ============================================================
function toast(msg, type = 'success') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  const icon = { success: 'ti-circle-check', error: 'ti-alert-circle', info: 'ti-info-circle' }[type] || 'ti-info-circle';
  t.innerHTML = `<i class="ti ${icon}"></i> <span>${escapeHtml(msg)}</span>`;
  container.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}

// ============================================================
// Modal helpers
// ============================================================
function openModal(id) { document.getElementById(id)?.classList.add('open'); }
function closeModal(id) { document.getElementById(id)?.classList.remove('open'); }

// ============================================================
// Confirm dialog
// ============================================================
function confirmAction(message, onConfirm) {
  if (confirm(message)) onConfirm();
}

// ============================================================
// Sidebar render (shared)
// ============================================================
function renderSidebar(activePage) {
  const user = getUser();
  return `
    <div class="sidebar-header">
      <div class="logo-mark">ر</div>
      <div>
        <div class="name-ar">مصرف الرشيد</div>
        <div class="name-en">ADMIN PANEL</div>
      </div>
    </div>
    <ul class="sidebar-menu">
      <li class="sidebar-section">الرئيسية</li>
      <li><a href="dashboard.html" class="${activePage === 'dashboard' ? 'active' : ''}"><i class="ti ti-layout-dashboard"></i> لوحة التحكم</a></li>
      
      <li class="sidebar-section">المحتوى</li>
      <li><a href="news.html" class="${activePage === 'news' ? 'active' : ''}"><i class="ti ti-news"></i> الأخبار والتعاميم</a></li>
      <li><a href="services.html" class="${activePage === 'services' ? 'active' : ''}"><i class="ti ti-briefcase"></i> الخدمات</a></li>
      <li><a href="branches.html" class="${activePage === 'branches' ? 'active' : ''}"><i class="ti ti-building-bank"></i> الفروع</a></li>
      <li><a href="currencies.html" class="${activePage === 'currencies' ? 'active' : ''}"><i class="ti ti-currency-dollar"></i> العملات</a></li>
      <li><a href="banners.html" class="${activePage === 'banners' ? 'active' : ''}"><i class="ti ti-photo"></i> البانرات والإعلانات</a></li>
      <li><a href="pages.html" class="${activePage === 'pages' ? 'active' : ''}"><i class="ti ti-file"></i> الصفحات الثابتة</a></li>
      <li><a href="faqs.html" class="${activePage === 'faqs' ? 'active' : ''}"><i class="ti ti-help"></i> الأسئلة الشائعة</a></li>
      
      <li class="sidebar-section">الطلبات</li>
      <li><a href="requests.html" class="${activePage === 'requests' ? 'active' : ''}"><i class="ti ti-file-text"></i> الطلبات الإلكترونية</a></li>
      <li><a href="messages.html" class="${activePage === 'messages' ? 'active' : ''}"><i class="ti ti-mail"></i> رسائل الاتصال</a></li>
      
      ${['super_admin', 'admin'].includes(user.role) ? `
      <li class="sidebar-section">الإدارة</li>
      <li><a href="users.html" class="${activePage === 'users' ? 'active' : ''}"><i class="ti ti-users"></i> المستخدمون</a></li>
      <li><a href="settings.html" class="${activePage === 'settings' ? 'active' : ''}"><i class="ti ti-settings"></i> الإعدادات</a></li>
      <li><a href="activity-log.html" class="${activePage === 'activity-log' ? 'active' : ''}"><i class="ti ti-history"></i> سجل النشاطات</a></li>
      ` : ''}
      
      <li class="sidebar-section">الحساب</li>
      <li><a href="profile.html"><i class="ti ti-user"></i> الملف الشخصي</a></li>
      <li><a href="#" onclick="logout(); return false;"><i class="ti ti-logout"></i> تسجيل الخروج</a></li>
    </ul>
  `;
}

// ============================================================
// Topbar render
// ============================================================
function renderTopbar(title) {
  const user = getUser();
  const initial = (user.full_name || 'U').charAt(0);
  return `
    <button class="sidebar-toggle" onclick="document.querySelector('.sidebar').classList.toggle('open')"><i class="ti ti-menu-2"></i></button>
    <div class="topbar-title">${title}</div>
    <div class="topbar-actions">
      <button class="topbar-btn" title="عرض الموقع" onclick="window.open('/index.html', '_blank')"><i class="ti ti-external-link"></i></button>
      <div class="user-menu" onclick="window.location.href='profile.html'">
        <div class="user-avatar">${initial}</div>
        <div class="user-info">
          <div class="name">${escapeHtml(user.full_name || 'مستخدم')}</div>
          <div class="role">${{ super_admin: 'مدير عام', admin: 'مدير', editor: 'محرر', viewer: 'مشاهد' }[user.role] || ''}</div>
        </div>
      </div>
    </div>
  `;
}

// Layout initializer for all admin pages
function initLayout(activePage, title) {
  if (!checkAuth()) return;
  const sidebar = document.querySelector('.sidebar');
  if (sidebar) sidebar.innerHTML = renderSidebar(activePage);
  const topbar = document.querySelector('.topbar');
  if (topbar) topbar.innerHTML = renderTopbar(title);
}
