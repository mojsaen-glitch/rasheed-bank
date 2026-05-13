// ============================================================
// Shared header/footer loader
// ============================================================

const headerHTML = `
  <div class="top-bar">
    <div class="container">
      <div class="top-bar-info">
        <span><i class="ti ti-phone"></i> مركز الاتصال: 1551</span>
        <span><i class="ti ti-mail"></i> info@rasheedbank.iq</span>
        <span><i class="ti ti-clock"></i> الأحد - الخميس: 8:30 - 14:30</span>
      </div>
      <div class="top-bar-actions">
        <a href="track-request.html"><i class="ti ti-search"></i> تتبع طلب</a>
        <a href="login.html"><i class="ti ti-user"></i> تسجيل الدخول</a>
      </div>
    </div>
  </div>
  <header class="header">
    <div class="header-inner">
      <a href="index.html" class="logo">
        <div class="logo-mark">ر</div>
        <div class="logo-text">
          <span class="name-ar">مصرف الرشيد</span>
          <span class="name-en">RASHEED BANK</span>
        </div>
      </a>
      <nav class="main-nav" id="mainNav">
        <ul>
          <li><a href="index.html">الرئيسية</a></li>
          <li class="has-dropdown">
            <a href="about.html">عن المصرف</a>
            <ul class="dropdown">
              <li><a href="about.html">نبذة عنا</a></li>
              <li><a href="vision-mission.html">الرؤية والرسالة</a></li>
              <li><a href="history.html">تاريخ المصرف</a></li>
            </ul>
          </li>
          <li class="has-dropdown">
            <a href="services.html">الخدمات</a>
            <ul class="dropdown">
              <li><a href="services.html?type=loan">القروض</a></li>
              <li><a href="services.html?type=account">الحسابات</a></li>
              <li><a href="services.html?type=card">البطاقات</a></li>
              <li><a href="loan-calculator.html">حاسبة القروض</a></li>
            </ul>
          </li>
          <li><a href="branches.html">الفروع</a></li>
          <li><a href="currencies.html">أسعار العملات</a></li>
          <li><a href="news.html">الأخبار</a></li>
          <li><a href="requests.html">طلبات إلكترونية</a></li>
          <li><a href="contact.html">اتصل بنا</a></li>
        </ul>
        <button class="btn-search" onclick="openSearch()"><i class="ti ti-search"></i></button>
      </nav>
      <button class="mobile-toggle" onclick="toggleMenu()"><i class="ti ti-menu-2"></i></button>
    </div>
  </header>
`;

const footerHTML = `
  <footer class="footer">
    <div class="container">
      <div class="footer-grid">
        <div class="footer-about">
          <div class="logo">
            <div class="logo-mark">ر</div>
            <div class="logo-text">
              <span class="name-ar">مصرف الرشيد</span>
              <span class="name-en">RASHEED BANK</span>
            </div>
          </div>
          <p>تأسس مصرف الرشيد عام 1988 ويعد ثاني أكبر مصرف حكومي في العراق. نسعى لخدمتكم دعماً للاقتصاد الوطني.</p>
          <div class="footer-social">
            <a href="#"><i class="ti ti-brand-facebook"></i></a>
            <a href="#"><i class="ti ti-brand-instagram"></i></a>
            <a href="#"><i class="ti ti-brand-twitter"></i></a>
            <a href="#"><i class="ti ti-brand-linkedin"></i></a>
          </div>
        </div>
        <div>
          <h4>روابط سريعة</h4>
          <ul>
            <li><a href="about.html">عن المصرف</a></li>
            <li><a href="services.html">الخدمات</a></li>
            <li><a href="branches.html">الفروع</a></li>
            <li><a href="news.html">الأخبار</a></li>
            <li><a href="contact.html">اتصل بنا</a></li>
          </ul>
        </div>
        <div>
          <h4>الخدمات</h4>
          <ul>
            <li><a href="services.html?type=loan">القروض</a></li>
            <li><a href="services.html?type=account">الحسابات</a></li>
            <li><a href="services.html?type=card">البطاقات</a></li>
            <li><a href="loan-calculator.html">حاسبة القروض</a></li>
            <li><a href="track-request.html">تتبع الطلبات</a></li>
          </ul>
        </div>
        <div>
          <h4>الاتصال</h4>
          <ul>
            <li><a href="#"><i class="ti ti-map-pin"></i> بغداد - حي الرشيد - محلة 110</a></li>
            <li><a href="tel:1551"><i class="ti ti-phone"></i> 1551</a></li>
            <li><a href="mailto:info@rasheedbank.iq"><i class="ti ti-mail"></i> info@rasheedbank.iq</a></li>
          </ul>
        </div>
      </div>
      <div class="footer-bottom">
        © 2025 مصرف الرشيد - جميع الحقوق محفوظة | <a href="privacy.html" style="color: var(--primary-light);">سياسة الخصوصية</a>
      </div>
    </div>
  </footer>
`;

document.addEventListener('DOMContentLoaded', () => {
  const hp = document.getElementById('header-placeholder');
  if (hp) hp.innerHTML = headerHTML;
  const fp = document.getElementById('footer-placeholder');
  if (fp) fp.innerHTML = footerHTML;
});
