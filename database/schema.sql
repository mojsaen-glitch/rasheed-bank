-- ============================================================
-- مصرف الرشيد - قاعدة البيانات الكاملة
-- Rasheed Bank Database Schema
-- ============================================================

-- تفعيل الإضافات
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- 1. المستخدمون والصلاحيات
-- ============================================================

CREATE TYPE user_role AS ENUM ('super_admin', 'admin', 'editor', 'viewer');
CREATE TYPE user_status AS ENUM ('active', 'inactive', 'suspended');

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name VARCHAR(200) NOT NULL,
    full_name_en VARCHAR(200),
    phone VARCHAR(20),
    role user_role NOT NULL DEFAULT 'viewer',
    status user_status NOT NULL DEFAULT 'active',
    avatar_url TEXT,
    last_login_at TIMESTAMPTZ,
    last_login_ip VARCHAR(45),
    failed_login_attempts INT DEFAULT 0,
    locked_until TIMESTAMPTZ,
    must_change_password BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    created_by UUID REFERENCES users(id)
);

CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);

-- ============================================================
-- 2. الأقسام (التصنيفات)
-- ============================================================

CREATE TABLE categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug VARCHAR(100) UNIQUE NOT NULL,
    name_ar VARCHAR(200) NOT NULL,
    name_en VARCHAR(200),
    description_ar TEXT,
    description_en TEXT,
    icon VARCHAR(50),
    parent_id UUID REFERENCES categories(id) ON DELETE SET NULL,
    display_order INT DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_categories_slug ON categories(slug);
CREATE INDEX idx_categories_parent ON categories(parent_id);

-- ============================================================
-- 3. الأخبار والتعاميم
-- ============================================================

CREATE TYPE news_type AS ENUM ('news', 'announcement', 'circular', 'press_release');
CREATE TYPE publish_status AS ENUM ('draft', 'published', 'archived');

CREATE TABLE news (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug VARCHAR(250) UNIQUE NOT NULL,
    type news_type NOT NULL DEFAULT 'news',
    title_ar VARCHAR(500) NOT NULL,
    title_en VARCHAR(500),
    excerpt_ar TEXT,
    excerpt_en TEXT,
    content_ar TEXT NOT NULL,
    content_en TEXT,
    featured_image TEXT,
    gallery JSONB DEFAULT '[]'::jsonb,
    attachments JSONB DEFAULT '[]'::jsonb,
    category_id UUID REFERENCES categories(id) ON DELETE SET NULL,
    tags TEXT[],
    status publish_status DEFAULT 'draft',
    is_featured BOOLEAN DEFAULT false,
    is_breaking BOOLEAN DEFAULT false,
    views_count INT DEFAULT 0,
    published_at TIMESTAMPTZ,
    author_id UUID REFERENCES users(id) ON DELETE SET NULL,
    meta_title VARCHAR(200),
    meta_description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_news_slug ON news(slug);
CREATE INDEX idx_news_type ON news(type);
CREATE INDEX idx_news_status ON news(status);
CREATE INDEX idx_news_published ON news(published_at DESC);
CREATE INDEX idx_news_featured ON news(is_featured) WHERE is_featured = true;
CREATE INDEX idx_news_category ON news(category_id);

-- ============================================================
-- 4. الخدمات المصرفية
-- ============================================================

CREATE TYPE service_type AS ENUM ('loan', 'account', 'card', 'transfer', 'investment', 'other');

CREATE TABLE services (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug VARCHAR(150) UNIQUE NOT NULL,
    type service_type NOT NULL,
    name_ar VARCHAR(200) NOT NULL,
    name_en VARCHAR(200),
    short_description_ar TEXT,
    short_description_en TEXT,
    description_ar TEXT NOT NULL,
    description_en TEXT,
    features JSONB DEFAULT '[]'::jsonb,
    requirements JSONB DEFAULT '[]'::jsonb,
    benefits JSONB DEFAULT '[]'::jsonb,
    
    -- خاص بالقروض
    min_amount NUMERIC(15,2),
    max_amount NUMERIC(15,2),
    interest_rate NUMERIC(5,2),
    min_duration_months INT,
    max_duration_months INT,
    interest_type VARCHAR(50),
    
    icon VARCHAR(50),
    image TEXT,
    display_order INT DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    is_featured BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_services_slug ON services(slug);
CREATE INDEX idx_services_type ON services(type);
CREATE INDEX idx_services_active ON services(is_active) WHERE is_active = true;

-- ============================================================
-- 5. الفروع
-- ============================================================

CREATE TABLE branches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    branch_code VARCHAR(20) UNIQUE NOT NULL,
    name_ar VARCHAR(200) NOT NULL,
    name_en VARCHAR(200),
    governorate VARCHAR(100) NOT NULL,
    city VARCHAR(100),
    district VARCHAR(100),
    address_ar TEXT NOT NULL,
    address_en TEXT,
    phone VARCHAR(50),
    phone2 VARCHAR(50),
    fax VARCHAR(50),
    email VARCHAR(150),
    manager_name VARCHAR(200),
    working_hours TEXT,
    services TEXT[],
    latitude NUMERIC(10,7),
    longitude NUMERIC(10,7),
    has_atm BOOLEAN DEFAULT false,
    has_currency_exchange BOOLEAN DEFAULT false,
    is_main_branch BOOLEAN DEFAULT false,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_branches_code ON branches(branch_code);
CREATE INDEX idx_branches_governorate ON branches(governorate);
CREATE INDEX idx_branches_active ON branches(is_active) WHERE is_active = true;

-- ============================================================
-- 6. أسعار العملات
-- ============================================================

CREATE TABLE currencies (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    code VARCHAR(10) UNIQUE NOT NULL,
    name_ar VARCHAR(100) NOT NULL,
    name_en VARCHAR(100),
    symbol VARCHAR(10),
    flag_url TEXT,
    buy_rate NUMERIC(15,4) NOT NULL,
    sell_rate NUMERIC(15,4) NOT NULL,
    is_active BOOLEAN DEFAULT true,
    display_order INT DEFAULT 0,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE currency_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    currency_id UUID REFERENCES currencies(id) ON DELETE CASCADE,
    buy_rate NUMERIC(15,4) NOT NULL,
    sell_rate NUMERIC(15,4) NOT NULL,
    recorded_at TIMESTAMPTZ DEFAULT NOW(),
    updated_by UUID REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX idx_currency_history_currency ON currency_history(currency_id, recorded_at DESC);

-- ============================================================
-- 7. الطلبات الإلكترونية
-- ============================================================

CREATE TYPE request_type AS ENUM ('loan', 'account_opening', 'card', 'complaint', 'inquiry', 'other');
CREATE TYPE request_status AS ENUM ('pending', 'in_review', 'approved', 'rejected', 'completed', 'cancelled');

CREATE TABLE requests (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    request_number VARCHAR(30) UNIQUE NOT NULL,
    type request_type NOT NULL,
    service_id UUID REFERENCES services(id) ON DELETE SET NULL,
    
    -- بيانات مقدم الطلب
    full_name VARCHAR(200) NOT NULL,
    national_id VARCHAR(20),
    phone VARCHAR(20) NOT NULL,
    email VARCHAR(150),
    governorate VARCHAR(100),
    address TEXT,
    date_of_birth DATE,
    
    -- بيانات الطلب
    request_details JSONB DEFAULT '{}'::jsonb,
    attachments JSONB DEFAULT '[]'::jsonb,
    notes TEXT,
    
    status request_status DEFAULT 'pending',
    assigned_to UUID REFERENCES users(id) ON DELETE SET NULL,
    admin_notes TEXT,
    rejection_reason TEXT,
    
    submitted_at TIMESTAMPTZ DEFAULT NOW(),
    reviewed_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    
    ip_address VARCHAR(45),
    user_agent TEXT
);

CREATE INDEX idx_requests_number ON requests(request_number);
CREATE INDEX idx_requests_type ON requests(type);
CREATE INDEX idx_requests_status ON requests(status);
CREATE INDEX idx_requests_submitted ON requests(submitted_at DESC);
CREATE INDEX idx_requests_phone ON requests(phone);

-- ============================================================
-- 8. أسئلة شائعة
-- ============================================================

CREATE TABLE faqs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    question_ar TEXT NOT NULL,
    question_en TEXT,
    answer_ar TEXT NOT NULL,
    answer_en TEXT,
    category VARCHAR(100),
    display_order INT DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_faqs_category ON faqs(category);
CREATE INDEX idx_faqs_active ON faqs(is_active) WHERE is_active = true;

-- ============================================================
-- 9. الإعلانات المنبثقة (Banners/Sliders)
-- ============================================================

CREATE TYPE banner_position AS ENUM ('hero_slider', 'top_banner', 'middle_banner', 'sidebar', 'popup');

CREATE TABLE banners (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title_ar VARCHAR(300) NOT NULL,
    title_en VARCHAR(300),
    subtitle_ar TEXT,
    subtitle_en TEXT,
    image_url TEXT NOT NULL,
    mobile_image_url TEXT,
    link_url TEXT,
    button_text_ar VARCHAR(100),
    button_text_en VARCHAR(100),
    position banner_position NOT NULL,
    display_order INT DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    starts_at TIMESTAMPTZ,
    ends_at TIMESTAMPTZ,
    clicks_count INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_banners_position ON banners(position);
CREATE INDEX idx_banners_active ON banners(is_active) WHERE is_active = true;

-- ============================================================
-- 10. الصفحات الثابتة
-- ============================================================

CREATE TABLE pages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    slug VARCHAR(150) UNIQUE NOT NULL,
    title_ar VARCHAR(300) NOT NULL,
    title_en VARCHAR(300),
    content_ar TEXT NOT NULL,
    content_en TEXT,
    meta_title VARCHAR(200),
    meta_description TEXT,
    is_published BOOLEAN DEFAULT true,
    show_in_menu BOOLEAN DEFAULT false,
    menu_order INT DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    updated_by UUID REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX idx_pages_slug ON pages(slug);
CREATE INDEX idx_pages_published ON pages(is_published) WHERE is_published = true;

-- ============================================================
-- 11. الاتصال والشكاوى
-- ============================================================

CREATE TYPE contact_status AS ENUM ('new', 'in_progress', 'resolved', 'closed');

CREATE TABLE contact_messages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    full_name VARCHAR(200) NOT NULL,
    email VARCHAR(150),
    phone VARCHAR(20),
    subject VARCHAR(300) NOT NULL,
    message TEXT NOT NULL,
    status contact_status DEFAULT 'new',
    assigned_to UUID REFERENCES users(id) ON DELETE SET NULL,
    response TEXT,
    responded_at TIMESTAMPTZ,
    ip_address VARCHAR(45),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_contact_status ON contact_messages(status);
CREATE INDEX idx_contact_created ON contact_messages(created_at DESC);

-- ============================================================
-- 12. سجل النشاطات (Audit Log)
-- ============================================================

CREATE TABLE activity_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    entity_type VARCHAR(50),
    entity_id UUID,
    old_values JSONB,
    new_values JSONB,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_activity_user ON activity_logs(user_id);
CREATE INDEX idx_activity_action ON activity_logs(action);
CREATE INDEX idx_activity_created ON activity_logs(created_at DESC);

-- ============================================================
-- 13. الإعدادات العامة
-- ============================================================

CREATE TABLE settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    setting_key VARCHAR(100) UNIQUE NOT NULL,
    setting_value TEXT,
    setting_type VARCHAR(20) DEFAULT 'text',
    category VARCHAR(50),
    description TEXT,
    is_public BOOLEAN DEFAULT false,
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    updated_by UUID REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX idx_settings_key ON settings(setting_key);
CREATE INDEX idx_settings_public ON settings(is_public) WHERE is_public = true;

-- ============================================================
-- 14. النشرة البريدية
-- ============================================================

CREATE TABLE newsletter_subscribers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(150) UNIQUE NOT NULL,
    full_name VARCHAR(200),
    is_active BOOLEAN DEFAULT true,
    confirmation_token VARCHAR(100),
    is_confirmed BOOLEAN DEFAULT false,
    subscribed_at TIMESTAMPTZ DEFAULT NOW(),
    unsubscribed_at TIMESTAMPTZ
);

-- ============================================================
-- 15. زيارات الموقع (Analytics)
-- ============================================================

CREATE TABLE page_views (
    id BIGSERIAL PRIMARY KEY,
    page_path VARCHAR(300) NOT NULL,
    page_title VARCHAR(300),
    referrer TEXT,
    ip_address VARCHAR(45),
    user_agent TEXT,
    country VARCHAR(50),
    device_type VARCHAR(20),
    browser VARCHAR(50),
    session_id VARCHAR(100),
    viewed_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_pageviews_path ON page_views(page_path);
CREATE INDEX idx_pageviews_viewed ON page_views(viewed_at DESC);
CREATE INDEX idx_pageviews_session ON page_views(session_id);

-- ============================================================
-- Triggers لتحديث updated_at تلقائياً
-- ============================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER set_categories_updated_at BEFORE UPDATE ON categories FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER set_news_updated_at BEFORE UPDATE ON news FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER set_services_updated_at BEFORE UPDATE ON services FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER set_branches_updated_at BEFORE UPDATE ON branches FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER set_currencies_updated_at BEFORE UPDATE ON currencies FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER set_faqs_updated_at BEFORE UPDATE ON faqs FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER set_banners_updated_at BEFORE UPDATE ON banners FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER set_pages_updated_at BEFORE UPDATE ON pages FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER set_settings_updated_at BEFORE UPDATE ON settings FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================
-- Function لتوليد رقم الطلب تلقائياً
-- ============================================================

CREATE OR REPLACE FUNCTION generate_request_number()
RETURNS TRIGGER AS $$
DECLARE
    new_number TEXT;
    year_prefix TEXT;
    counter INT;
BEGIN
    year_prefix := TO_CHAR(NOW(), 'YY');
    
    SELECT COALESCE(MAX(CAST(SUBSTRING(request_number FROM 8) AS INTEGER)), 0) + 1
    INTO counter
    FROM requests
    WHERE request_number LIKE 'RB' || year_prefix || '%';
    
    new_number := 'RB' || year_prefix || LPAD(counter::TEXT, 6, '0');
    NEW.request_number := new_number;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_request_number
    BEFORE INSERT ON requests
    FOR EACH ROW
    WHEN (NEW.request_number IS NULL OR NEW.request_number = '')
    EXECUTE FUNCTION generate_request_number();

-- ============================================================
-- البيانات الأولية (Seed Data)
-- ============================================================

-- مستخدم Admin افتراضي
-- كلمة المرور: Admin@123 (يجب تغييرها فوراً)
INSERT INTO users (username, email, password_hash, full_name, role, must_change_password)
VALUES (
    'admin',
    'admin@rasheedbank.iq',
    '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy',
    'مدير النظام',
    'super_admin',
    true
);

-- الإعدادات العامة
INSERT INTO settings (setting_key, setting_value, setting_type, category, description, is_public) VALUES
('site_name_ar', 'مصرف الرشيد', 'text', 'general', 'اسم الموقع بالعربية', true),
('site_name_en', 'Rasheed Bank', 'text', 'general', 'اسم الموقع بالإنجليزية', true),
('site_slogan_ar', 'نسعى لخدمتكم دعماً للاقتصاد الوطني', 'text', 'general', 'الشعار', true),
('contact_phone', '1551', 'text', 'contact', 'رقم الاتصال الرئيسي', true),
('contact_email', 'info@rasheedbank.iq', 'text', 'contact', 'البريد الإلكتروني', true),
('contact_address', 'بغداد - حي الرشيد - محلة 110 - شارع 25', 'text', 'contact', 'العنوان', true),
('facebook_url', 'https://www.facebook.com/RasheedBank', 'text', 'social', 'الفيسبوك', true),
('instagram_url', 'https://www.instagram.com/rasheed.bank', 'text', 'social', 'الانستغرام', true),
('primary_color', '#3771c8', 'text', 'theme', 'اللون الرئيسي', true),
('secondary_color', '#ffffff', 'text', 'theme', 'اللون الثانوي', true);

-- التصنيفات الأساسية
INSERT INTO categories (slug, name_ar, name_en, icon, display_order) VALUES
('news', 'أخبار', 'News', 'ti-news', 1),
('announcements', 'إعلانات', 'Announcements', 'ti-speakerphone', 2),
('circulars', 'تعاميم', 'Circulars', 'ti-file-text', 3),
('press', 'بيانات صحفية', 'Press Releases', 'ti-news', 4);

-- العملات الأساسية
INSERT INTO currencies (code, name_ar, name_en, symbol, buy_rate, sell_rate, display_order) VALUES
('USD', 'دولار أمريكي', 'US Dollar', '$', 1310.00, 1320.00, 1),
('EUR', 'يورو', 'Euro', '€', 1420.00, 1435.00, 2),
('GBP', 'جنيه إسترليني', 'British Pound', '£', 1650.00, 1670.00, 3),
('SAR', 'ريال سعودي', 'Saudi Riyal', '﷼', 349.00, 352.00, 4),
('AED', 'درهم إماراتي', 'UAE Dirham', 'د.إ', 356.00, 359.00, 5),
('TRY', 'ليرة تركية', 'Turkish Lira', '₺', 38.50, 39.20, 6),
('JOD', 'دينار أردني', 'Jordanian Dinar', 'JD', 1846.00, 1862.00, 7),
('KWD', 'دينار كويتي', 'Kuwaiti Dinar', 'KD', 4250.00, 4280.00, 8);

-- خدمات نموذجية (قروض)
INSERT INTO services (slug, type, name_ar, name_en, short_description_ar, description_ar, min_amount, max_amount, interest_rate, max_duration_months, interest_type, icon, is_featured, is_active) VALUES
('housing-loan', 'loan', 'القرض السكني', 'Housing Loan', 'قرض لشراء أو بناء أو ترميم المسكن',
'قرض سكني يمنح للموظفين والمواطنين بحد أعلى 60 مليون دينار عراقي، مدة القرض 7 سنوات وبفائدة سنوية متناقصة.',
20000000, 100000000, 2.0, 120, 'متناقصة', 'ti-home', true, true),

('personal-loan', 'loan', 'القرض الشخصي', 'Personal Loan', 'قرض شخصي للموظفين',
'يمنح للموظفين والمواطنين بحد أعلى 30 مليون دينار، مدة القرض 7 سنوات وبفائدة سنوية متناقصة.',
5000000, 30000000, 8.0, 84, 'متناقصة', 'ti-user', true, true),

('commercial-loan', 'loan', 'القرض التجاري', 'Commercial Loan', 'قرض تجاري للأفراد والشركات',
'يمنح للأفراد والشركات بدون تحديد سقف للمنح، برهن الضمانات العقارية التجارية والسكنية ورهن المكائن والمعدات، مدة التسديد 1-5 سنوات وبفائدة 8% سنوياً متناقصة.',
NULL, NULL, 8.0, 60, 'متناقصة', 'ti-briefcase', true, true),

('service-loan', 'loan', 'قرض الخدمة', 'Service Loan', 'قرض الخدمة بـ 10 مليون دينار',
'مبلغ الخدمة 10 مليون دينار وبفائدة 8% وبمدة 5 سنوات يتم المنح من خلال فروع المصرف.',
1000000, 10000000, 8.0, 60, 'متناقصة', 'ti-coin', false, true);

-- خدمات الحسابات
INSERT INTO services (slug, type, name_ar, name_en, short_description_ar, description_ar, icon, is_active) VALUES
('savings-account', 'account', 'حساب التوفير', 'Savings Account', 'حساب توفير بفوائد تنافسية',
'حساب توفير يتيح لك إيداع أموالك والحصول على فوائد تنافسية مع إمكانية السحب في أي وقت.',
'ti-pig-money', true),

('current-account', 'account', 'الحساب الجاري', 'Current Account', 'حساب جاري للأفراد والشركات',
'حساب جاري للمعاملات اليومية مع توفير دفاتر شيكات وخدمات مصرفية متكاملة.',
'ti-wallet', true),

('fixed-deposit', 'account', 'الودائع الثابتة', 'Fixed Deposits', 'ودائع ثابتة بفوائد مرتفعة',
'حسابات ودائع ثابتة بفوائد مرتفعة مع خيارات متعددة لمدد الإيداع.',
'ti-lock', true);

-- فروع رئيسية نموذجية
INSERT INTO branches (branch_code, name_ar, governorate, city, address_ar, phone, working_hours, has_atm, is_main_branch, latitude, longitude) VALUES
('BGD-001', 'الإدارة العامة', 'بغداد', 'بغداد', 'حي الرشيد - محلة 110 - شارع 25', '07901234567', 'الأحد - الخميس: 8:30 - 14:30', true, true, 33.3152, 44.3661),
('BGD-002', 'فرع الكرادة', 'بغداد', 'بغداد', 'الكرادة - شارع 62', '07901234568', 'الأحد - الخميس: 8:30 - 14:30', true, false, 33.3050, 44.4250),
('BGD-003', 'فرع المنصور', 'بغداد', 'بغداد', 'المنصور - الشارع الرئيسي', '07901234569', 'الأحد - الخميس: 8:30 - 14:30', true, false, 33.3128, 44.3550),
('BSR-001', 'فرع البصرة', 'البصرة', 'البصرة', 'شارع الكورنيش', '07901234570', 'الأحد - الخميس: 8:30 - 14:30', true, false, 30.5085, 47.7804),
('NJF-001', 'فرع النجف', 'النجف', 'النجف', 'شارع الرسول', '07901234571', 'الأحد - الخميس: 8:30 - 14:30', true, false, 32.0000, 44.3333),
('ERB-001', 'فرع أربيل', 'أربيل', 'أربيل', 'شارع 60 متر', '07901234572', 'الأحد - الخميس: 8:30 - 14:30', true, false, 36.1900, 44.0090);

-- أسئلة شائعة
INSERT INTO faqs (question_ar, answer_ar, category, display_order) VALUES
('كيف يمكنني فتح حساب في مصرف الرشيد؟', 'يمكنك زيارة أقرب فرع لك مع إحضار البطاقة الوطنية وبطاقة السكن وصورة شخصية حديثة.', 'حسابات', 1),
('ما هي شروط الحصول على قرض سكني؟', 'يجب أن تكون موظفاً حكومياً أو في القطاع الخاص، وتقديم ضمانات وفقاً للمبلغ المطلوب.', 'قروض', 2),
('كيف أتقدم بطلب قرض إلكترونياً؟', 'يمكنك التقدم بطلب القرض من خلال خانة "طلبات إلكترونية" في الموقع وملء النموذج المطلوب.', 'قروض', 3),
('ما هي ساعات الدوام الرسمي للمصرف؟', 'يعمل المصرف من الأحد إلى الخميس من الساعة 8:30 صباحاً حتى 14:30 ظهراً.', 'عام', 4),
('هل توجد ماكنات صراف آلي تابعة للمصرف؟', 'نعم، توجد ماكنات صراف آلي في معظم فروع المصرف وفي عدة مواقع حيوية.', 'بطاقات', 5);

-- بانرات نموذجية
INSERT INTO banners (title_ar, subtitle_ar, image_url, link_url, button_text_ar, position, display_order) VALUES
('مصرف الرشيد', 'نسعى لخدمتكم دعماً للاقتصاد الوطني', '/images/banners/banner1.jpg', '/about', 'تعرف علينا', 'hero_slider', 1),
('قروض ميسرة', 'احصل على قرضك بأقل فائدة وأطول مدة سداد', '/images/banners/banner2.jpg', '/services/loans', 'تقدم بطلب', 'hero_slider', 2),
('خدمات مصرفية متكاملة', 'حسابات وبطاقات وخدمات إلكترونية متطورة', '/images/banners/banner3.jpg', '/services', 'استكشف الخدمات', 'hero_slider', 3);

-- صفحات ثابتة
INSERT INTO pages (slug, title_ar, content_ar, show_in_menu, menu_order, is_published) VALUES
('about', 'عن المصرف', '<h2>نبذة عن مصرف الرشيد</h2><p>تأسس مصرف الرشيد بموجب القانون رقم (52) لسنة 1988 وخضع لقانون الشركات العامة رقم (22) لسنة 1997. ثاني أكبر مصرف حكومي في العراق، يغطي كافة المحافظات العراقية ويمتلك 162 فرعاً.</p><p>يهدف مصرف الرشيد إلى المساهمة في دعم الاقتصاد الوطني من خلال الوظائف التي يقوم بها.</p>', true, 1, true),
('vision-mission', 'الرؤية والرسالة', '<h2>رؤيتنا</h2><p>أن نكون المصرف الرائد في تقديم الخدمات المصرفية المتطورة.</p><h2>رسالتنا</h2><p>تقديم خدمات مصرفية شاملة وعالية الجودة لجميع شرائح المجتمع العراقي.</p>', true, 2, true),
('history', 'تاريخ المصرف', '<h2>تاريخ مصرف الرشيد</h2><p>تأسس مصرف الرشيد عام 1988 برأسمال مليار دينار، وفي عام 2014 أصبح رأس مال المصرف 50 مليار دينار عراقي. في عام 2022 تم رفع العقوبات الأممية عن المصرف بعد 30 عاماً.</p>', true, 3, true),
('privacy', 'سياسة الخصوصية', '<h2>سياسة الخصوصية</h2><p>نلتزم في مصرف الرشيد بحماية خصوصية عملائنا...</p>', false, 0, true),
('terms', 'الشروط والأحكام', '<h2>الشروط والأحكام</h2><p>باستخدامك لموقع مصرف الرشيد فإنك توافق على الشروط التالية...</p>', false, 0, true);

-- ============================================================
-- Views مفيدة
-- ============================================================

CREATE OR REPLACE VIEW v_latest_news AS
SELECT 
    n.*,
    c.name_ar as category_name,
    u.full_name as author_name
FROM news n
LEFT JOIN categories c ON n.category_id = c.id
LEFT JOIN users u ON n.author_id = u.id
WHERE n.status = 'published'
ORDER BY n.published_at DESC;

CREATE OR REPLACE VIEW v_active_services AS
SELECT * FROM services WHERE is_active = true ORDER BY display_order, name_ar;

CREATE OR REPLACE VIEW v_active_branches AS
SELECT * FROM branches WHERE is_active = true ORDER BY governorate, name_ar;

-- ============================================================
-- نهاية الـ Schema
-- ============================================================
