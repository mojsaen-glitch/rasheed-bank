// ============================================================
// مصرف الرشيد - الملف المشترك للجافاسكربت
// ============================================================

const API_BASE = window.location.hostname === 'localhost' 
  ? 'http://localhost:3000/api/v1'
  : '/api/v1';

// API Client
const api = {
  async request(endpoint, options = {}) {
    try {
      const response = await fetch(`${API_BASE}${endpoint}`, {
        ...options,
        headers: {
          'Content-Type': 'application/json',
          ...(options.headers || {}),
        },
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error?.message || 'حدث خطأ');
      return data;
    } catch (err) {
      console.error('API Error:', err);
      throw err;
    }
  },
  get(endpoint) { return this.request(endpoint); },
  post(endpoint, body) { return this.request(endpoint, { method: 'POST', body: JSON.stringify(body) }); },
  put(endpoint, body) { return this.request(endpoint, { method: 'PUT', body: JSON.stringify(body) }); },
  delete(endpoint) { return this.request(endpoint, { method: 'DELETE' }); },
};

// Utilities
function formatDate(date) {
  if (!date) return '';
  const d = new Date(date);
  return d.toLocaleDateString('ar-IQ', { year: 'numeric', month: 'long', day: 'numeric' });
}

function formatNumber(num) {
  return new Intl.NumberFormat('ar-IQ').format(num);
}

function formatCurrency(amount, currency = 'IQD') {
  return formatNumber(Math.round(amount)) + ' د.ع';
}

// Mobile Menu
function toggleMenu() {
  document.getElementById('mainNav')?.classList.toggle('open');
}

function openSearch() {
  const term = prompt('ابحث في الموقع:');
  if (term) window.location.href = `search.html?q=${encodeURIComponent(term)}`;
}

// Hero Slider
let currentSlide = 0;
let slideInterval;

function initSlider() {
  const slides = document.getElementById('heroSlides');
  if (!slides) return;
  const dots = document.getElementById('heroDots');
  const total = slides.children.length;

  if (dots) {
    for (let i = 0; i < total; i++) {
      const btn = document.createElement('button');
      btn.onclick = () => goToSlide(i);
      if (i === 0) btn.classList.add('active');
      dots.appendChild(btn);
    }
  }

  startAutoSlide();
}

function startAutoSlide() {
  slideInterval = setInterval(() => changeSlide(1), 6000);
}

function changeSlide(direction) {
  const slides = document.getElementById('heroSlides');
  if (!slides) return;
  const total = slides.children.length;
  currentSlide = (currentSlide + direction + total) % total;
  goToSlide(currentSlide);
}

function goToSlide(index) {
  currentSlide = index;
  const slides = document.getElementById('heroSlides');
  if (!slides) return;
  // RTL: slide right
  slides.style.transform = `translateX(${index * 100}%)`;
  document.querySelectorAll('#heroDots button').forEach((b, i) => {
    b.classList.toggle('active', i === index);
  });
  clearInterval(slideInterval);
  startAutoSlide();
}

document.addEventListener('DOMContentLoaded', () => {
  initSlider();
  // Track page view
  fetch(`${API_BASE}/stats/track-view`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      page_path: window.location.pathname,
      page_title: document.title,
      referrer: document.referrer,
    }),
  }).catch(() => {});
});
