// ============================================================
// Homepage - Load dynamic data
// ============================================================

async function loadHomepage() {
  try {
    const { data } = await api.get('/public/homepage');
    renderFeaturedServices(data.featuredServices || []);
    renderCurrencies(data.currencies || []);
    renderLatestNews(data.latestNews || []);
    if (data.totalBranches) {
      const el = document.getElementById('stat-branches');
      if (el) el.textContent = data.totalBranches;
    }
  } catch (err) {
    console.error('Failed to load homepage:', err);
    // Fallback: show default content
    renderFeaturedServices([]);
    renderCurrencies([]);
    renderLatestNews([]);
  }
}

function renderFeaturedServices(services) {
  const container = document.getElementById('featuredServices');
  if (!container) return;
  
  if (services.length === 0) {
    container.innerHTML = `
      ${defaultServiceCard('ti-home', 'القرض السكني', 'قرض لشراء أو بناء أو ترميم المسكن بفائدة 2%', 'services.html?type=loan')}
      ${defaultServiceCard('ti-user', 'القرض الشخصي', 'قرض شخصي للموظفين بحد أعلى 30 مليون دينار', 'services.html?type=loan')}
      ${defaultServiceCard('ti-briefcase', 'القرض التجاري', 'قروض تجارية للأفراد والشركات بدون سقف للمنح', 'services.html?type=loan')}
      ${defaultServiceCard('ti-wallet', 'الحساب الجاري', 'حسابات جارية للأفراد والشركات', 'services.html?type=account')}
    `;
    return;
  }

  container.innerHTML = services.map(s => `
    <a href="services-detail.html?slug=${s.slug}" class="service-card">
      <div class="service-icon"><i class="ti ${s.icon || 'ti-coin'}"></i></div>
      <h3>${s.name_ar}</h3>
      <p>${s.short_description_ar || ''}</p>
      <span class="service-link">اقرأ المزيد <i class="ti ti-arrow-left"></i></span>
    </a>
  `).join('');
}

function defaultServiceCard(icon, title, desc, link) {
  return `
    <a href="${link}" class="service-card">
      <div class="service-icon"><i class="ti ${icon}"></i></div>
      <h3>${title}</h3>
      <p>${desc}</p>
      <span class="service-link">اقرأ المزيد <i class="ti ti-arrow-left"></i></span>
    </a>
  `;
}

function renderCurrencies(currencies) {
  const container = document.getElementById('currencyGrid');
  if (!container) return;

  if (currencies.length === 0) {
    container.innerHTML = '<p style="text-align:center; opacity:0.8; grid-column: 1/-1;">سيتم تحديث أسعار العملات قريباً</p>';
    return;
  }

  container.innerHTML = currencies.slice(0, 8).map(c => `
    <div class="currency-card">
      <div class="currency-header">
        <span class="currency-code">${c.code}</span>
        <span class="currency-name">${c.name_ar}</span>
      </div>
      <div class="currency-rates">
        <div class="currency-rate">
          <div class="label">شراء</div>
          <div class="value">${formatNumber(c.buy_rate)}</div>
        </div>
        <div class="currency-rate">
          <div class="label">بيع</div>
          <div class="value">${formatNumber(c.sell_rate)}</div>
        </div>
      </div>
    </div>
  `).join('');
}

function renderLatestNews(news) {
  const container = document.getElementById('latestNews');
  if (!container) return;

  if (news.length === 0) {
    container.innerHTML = `
      ${defaultNewsCard('إعلان', 'أحدث أخبار المصرف', 'سيتم نشر أحدث أخبار وإعلانات مصرف الرشيد هنا.')}
      ${defaultNewsCard('تعميم', 'تعاميم المصرف', 'تابع آخر التعاميم والإرشادات الصادرة عن إدارة المصرف.')}
      ${defaultNewsCard('بيان', 'بيانات صحفية', 'البيانات الصحفية الرسمية الصادرة عن مصرف الرشيد.')}
    `;
    return;
  }

  const typeLabels = {
    news: 'أخبار', announcement: 'إعلان', circular: 'تعميم', press_release: 'بيان صحفي'
  };

  container.innerHTML = news.slice(0, 6).map(n => `
    <a href="news-detail.html?slug=${n.slug}" class="news-card">
      <div class="news-image">
        ${n.featured_image ? `<img src="${n.featured_image}" alt="${n.title_ar}">` : `<div style="display:flex;align-items:center;justify-content:center;height:100%;color:white;font-size:48px;"><i class="ti ti-news"></i></div>`}
        <span class="news-badge">${typeLabels[n.type] || 'خبر'}</span>
      </div>
      <div class="news-content">
        <div class="news-date"><i class="ti ti-calendar"></i> ${formatDate(n.published_at)}</div>
        <h3>${n.title_ar}</h3>
        <p>${n.excerpt_ar || ''}</p>
        <span class="service-link">اقرأ المزيد <i class="ti ti-arrow-left"></i></span>
      </div>
    </a>
  `).join('');
}

function defaultNewsCard(badge, title, desc) {
  return `
    <div class="news-card">
      <div class="news-image">
        <div style="display:flex;align-items:center;justify-content:center;height:100%;color:white;font-size:48px;"><i class="ti ti-news"></i></div>
        <span class="news-badge">${badge}</span>
      </div>
      <div class="news-content">
        <div class="news-date"><i class="ti ti-calendar"></i> قريباً</div>
        <h3>${title}</h3>
        <p>${desc}</p>
      </div>
    </div>
  `;
}

document.addEventListener('DOMContentLoaded', loadHomepage);
