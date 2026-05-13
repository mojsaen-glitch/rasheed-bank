# 🏦 مصرف الرشيد - الموقع الإلكتروني الكامل

موقع إلكتروني متكامل لمصرف الرشيد العراقي مع لوحة تحكم احترافية.

## 📋 المحتويات

- موقع عام (Frontend) - HTML/CSS/JavaScript
- خادم خلفي (Backend) - Node.js + Fastify + TypeScript
- قاعدة بيانات - PostgreSQL عبر Supabase
- لوحة تحكم احترافية (Admin Panel)

---

## 🎨 الألوان والهوية

- **الأزرق الأساسي**: `#3771c8`
- **الأزرق الداكن**: `#2856a0`
- **الذهبي (تمييز)**: `#f4a826`
- **الأبيض**: `#ffffff`
- **الشعار**: حرف "ر" داخل دائرة زرقاء

---

## 🚀 طريقة التشغيل

### 1. إعداد قاعدة البيانات (Supabase)

1. اذهب إلى [supabase.com](https://supabase.com) وأنشئ مشروع جديد
2. من لوحة Supabase، اذهب إلى **SQL Editor**
3. انسخ محتوى ملف `database/schema.sql` كاملاً ونفّذه
4. من **Project Settings → API**، احصل على:
   - `Project URL` (مثل: `https://xxx.supabase.co`)
   - `service_role` key (مفتاح سري - **لا تشاركه**)
   - `anon` public key

### 2. إعداد الخادم (Backend)

```bash
cd backend
npm install
cp .env.example .env
# عدّل ملف .env بمعلومات Supabase
npm run dev
```

محتوى `.env`:
```env
PORT=3000
HOST=0.0.0.0
NODE_ENV=development
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_KEY=your-service-role-key
SUPABASE_ANON_KEY=your-anon-key
ALLOWED_ORIGINS=http://localhost:5500,http://127.0.0.1:5500
```

### 3. تشغيل الواجهة (Frontend)

أبسط طريقة هي استخدام Live Server في VS Code، أو:

```bash
cd frontend
# باستخدام Python
python -m http.server 5500
# أو باستخدام Node
npx http-server -p 5500
```

ثم افتح:
- **الموقع الرئيسي**: http://localhost:5500
- **لوحة التحكم**: http://localhost:5500/../admin/index.html (أو ضع المجلدين تحت سيرفر واحد)

### 4. الدخول للوحة التحكم

- **اسم المستخدم**: `admin`
- **كلمة المرور**: `Admin@123`

⚠️ **مهم جداً**: سيُطلب منك تغيير كلمة المرور فور تسجيل الدخول الأول.

---

## 📁 هيكل المشروع

```
rasheed-bank/
├── database/
│   └── schema.sql              # سكيما قاعدة البيانات الكاملة + بيانات أولية
│
├── backend/                    # الخادم الخلفي
│   ├── src/
│   │   ├── server.ts           # نقطة الدخول الرئيسية
│   │   ├── db/
│   │   │   └── supabase.ts     # عميل Supabase
│   │   ├── middleware/
│   │   │   └── auth.ts         # JWT + RBAC
│   │   ├── routes/             # جميع نقاط النهاية API
│   │   │   ├── auth.routes.ts
│   │   │   ├── news.routes.ts
│   │   │   ├── services.routes.ts
│   │   │   ├── branches.routes.ts
│   │   │   ├── currencies.routes.ts
│   │   │   ├── requests.routes.ts
│   │   │   ├── faqs.routes.ts
│   │   │   ├── banners.routes.ts
│   │   │   ├── pages.routes.ts
│   │   │   ├── contact.routes.ts
│   │   │   ├── settings.routes.ts
│   │   │   ├── users.routes.ts
│   │   │   ├── stats.routes.ts
│   │   │   ├── uploads.routes.ts
│   │   │   └── public.routes.ts
│   │   └── utils/
│   │       └── helpers.ts
│   ├── package.json
│   ├── tsconfig.json
│   └── .env.example
│
├── frontend/                   # الموقع العام
│   ├── index.html              # الصفحة الرئيسية
│   ├── about.html              # عن المصرف
│   ├── vision-mission.html     # الرؤية والرسالة
│   ├── history.html            # تاريخ المصرف
│   ├── services.html           # قائمة الخدمات
│   ├── services-detail.html    # تفاصيل خدمة
│   ├── loan-calculator.html    # حاسبة القروض
│   ├── branches.html           # الفروع
│   ├── currencies.html         # أسعار العملات + محوّل
│   ├── news.html               # الأخبار
│   ├── news-detail.html        # تفاصيل خبر
│   ├── requests.html           # نموذج طلبات إلكترونية
│   ├── track-request.html      # تتبع الطلب
│   ├── contact.html            # اتصل بنا
│   ├── privacy.html            # سياسة الخصوصية
│   ├── terms.html              # شروط الاستخدام
│   ├── css/
│   │   └── style.css           # ستايل الموقع الرئيسي
│   └── js/
│       ├── app.js              # تطبيق الواجهة المشترك
│       ├── homepage.js         # سكربت الصفحة الرئيسية
│       └── includes.js         # تحميل header/footer مشترك
│
└── admin/                      # لوحة التحكم
    ├── index.html              # تسجيل الدخول
    ├── change-password.html    # تغيير كلمة المرور الإجباري
    ├── dashboard.html          # لوحة الإحصائيات
    ├── news.html               # إدارة الأخبار
    ├── services.html           # إدارة الخدمات
    ├── branches.html           # إدارة الفروع
    ├── currencies.html         # إدارة العملات
    ├── banners.html            # إدارة البانرات
    ├── pages.html              # إدارة الصفحات الثابتة
    ├── faqs.html               # الأسئلة الشائعة
    ├── requests.html           # الطلبات الإلكترونية
    ├── request-detail.html     # تفاصيل طلب
    ├── messages.html           # رسائل الاتصال
    ├── users.html              # إدارة المستخدمين
    ├── settings.html           # إعدادات الموقع
    ├── activity-log.html       # سجل النشاطات
    ├── profile.html            # الملف الشخصي
    ├── css/
    │   └── admin.css
    └── js/
        └── admin.js
```

---

## 🛡️ الميزات الأمنية

- ✅ تشفير كلمات المرور باستخدام bcrypt
- ✅ المصادقة عبر JWT
- ✅ قفل الحساب بعد 5 محاولات دخول فاشلة لمدة 30 دقيقة
- ✅ تسجيل جميع الإجراءات في Activity Log
- ✅ سياسات RLS على قاعدة البيانات
- ✅ Rate Limiting على API
- ✅ Helmet للحماية من XSS
- ✅ CORS مضبوط
- ✅ التحقق من البيانات عبر Zod
- ✅ صلاحيات متعددة المستويات: super_admin, admin, editor, viewer

---

## 📊 الميزات الرئيسية

### الموقع العام:
- 📰 أخبار وإعلانات وتعاميم وبيانات صحفية
- 💼 4 أنواع قروض (سكني، شخصي، تجاري، خدمة)
- 🏦 شبكة فروع مع خرائط Google Maps
- 💱 محوّل عملات + جدول أسعار محدّث
- 🧮 حاسبة قروض (فائدة ثابتة/متناقصة)
- 📝 نظام طلبات إلكترونية مع رقم تتبع تلقائي
- 🔍 تتبع حالة الطلبات
- ❓ أسئلة شائعة
- 📧 نموذج اتصال
- 🎨 تصميم متجاوب RTL + خطوط Cairo/Tajawal
- 🎬 سلايدر رئيسي ديناميكي

### لوحة التحكم:
- 📈 لوحة قياس Dashboard مع رسوم Chart.js
- 📝 CRUD كامل للأخبار، الخدمات، الفروع، العملات، البانرات، الصفحات، الأسئلة الشائعة
- ⚙️ إدارة الطلبات مع workflow كامل (مستلم → مراجعة → موافقة/رفض → مكتمل)
- 💬 إدارة رسائل الاتصال مع نظام رد
- 👥 إدارة المستخدمين بصلاحيات متعددة
- 🔧 إعدادات الموقع (الألوان، الشعار، بيانات الاتصال، SEO، وسائل التواصل)
- 📜 سجل نشاطات
- 📊 إحصائيات حسب الحالة والوقت

---

## 🌐 نقاط النهاية (API)

البادئة: `/api/v1`

### المصادقة:
- `POST /auth/login` - تسجيل الدخول
- `GET /auth/me` - بيانات المستخدم الحالي
- `POST /auth/change-password` - تغيير كلمة المرور
- `POST /auth/logout` - تسجيل الخروج

### المحتوى العام:
- `GET /public/homepage` - بيانات الصفحة الرئيسية
- `GET /public/search?q=...` - البحث الموحد

### الأخبار:
- `GET /news` - قائمة (مع pagination و filters)
- `GET /news/:slug` - تفاصيل
- `POST /news` - إضافة (يحتاج صلاحية editor+)
- `PUT /news/:id` - تعديل
- `DELETE /news/:id` - حذف

### الخدمات:
- `GET /services` - قائمة
- `GET /services/:slug` - تفاصيل
- `POST /services/calculate-loan` - حاسبة القروض

### الفروع:
- `GET /branches` - قائمة
- `GET /branches/governorates` - قائمة المحافظات

### العملات:
- `GET /currencies` - الأسعار الحالية
- `POST /currencies/convert` - تحويل بين عملتين
- `GET /currencies/:id/history` - تاريخ التغيرات

### الطلبات:
- `POST /requests` - تقديم طلب جديد (عام)
- `GET /requests/track/:number` - تتبع طلب (عام)
- `GET /requests` - قائمة (إدارة)
- `GET /requests/:id` - تفاصيل (إدارة)
- `PUT /requests/:id` - تحديث الحالة

### رسائل الاتصال:
- `POST /contact` - إرسال رسالة (عام)
- `GET /contact` - قائمة (إدارة)
- `PUT /contact/:id` - الرد/تحديث الحالة

### المستخدمون (admin+):
- `GET /users` - قائمة
- `POST /users` - إضافة
- `PUT /users/:id` - تعديل
- `POST /users/:id/reset-password` - إعادة تعيين كلمة المرور
- `DELETE /users/:id` - حذف
- `GET /users/activity-log` - سجل النشاطات

### الإعدادات:
- `GET /settings` - الإعدادات العامة (عام)
- `GET /settings/admin` - جميع الإعدادات (إدارة)
- `POST /settings/bulk-update` - حفظ مجمّع

### الإحصائيات:
- `GET /stats/dashboard` - أرقام الـ Dashboard
- `GET /stats/requests-by-status` - توزيع الطلبات
- `GET /stats/requests-timeline` - الطلبات شهرياً
- `POST /stats/track-view` - تسجيل مشاهدة صفحة (عام)

### الرفع:
- `POST /uploads/image` - رفع صورة (10MB max)
- `POST /uploads/pdf` - رفع PDF

---

## 💻 المكدس التقني (Tech Stack)

**Backend:**
- Node.js + TypeScript
- Fastify (إطار HTTP)
- Supabase (PostgreSQL)
- JWT للمصادقة
- bcrypt لتشفير كلمات المرور
- Zod للتحقق من البيانات

**Frontend:**
- HTML5 + CSS3 + Vanilla JavaScript
- Cairo / Tajawal fonts (Google Fonts)
- Tabler Icons
- Chart.js (لوحة التحكم)

**Database:**
- PostgreSQL 15+ (عبر Supabase)
- 15 جدولاً
- Triggers تلقائية
- Row Level Security

---

## 📝 ملاحظات

1. **اللغة الافتراضية**: العربية (RTL)
2. **العملة الافتراضية**: الدينار العراقي (IQD)
3. **التوقيت**: التوقيت المحلي العراقي
4. **18 محافظة** عراقية مدعومة
5. **رقم الطلب**: يُولّد تلقائياً بصيغة `RBYYNNNNNN` (مثل RB25000001)
6. **مركز الاتصال**: 1551

---

## 🔄 الترقيات المستقبلية الموصى بها

- [ ] إضافة لغة إنجليزية (i18n)
- [ ] تكامل مع بوابة دفع للطلبات
- [ ] إشعارات SMS للعملاء
- [ ] إشعارات Email تلقائية
- [ ] CAPTCHA للنماذج العامة
- [ ] نظام الإحالات بين الموظفين
- [ ] تطبيق Flutter للعملاء
- [ ] رفع الوثائق مع الطلبات
- [ ] محرر نصوص غني (TinyMCE / CKEditor)

---

## 📞 الدعم

في حال واجهت أي مشكلة في التشغيل:
1. تأكد من إعداد ملف `.env` بشكل صحيح
2. تأكد من تنفيذ `schema.sql` بالكامل على Supabase
3. تحقق من سجلات الخادم في حال وجود أخطاء
4. تأكد من تطابق `ALLOWED_ORIGINS` مع عنوان الواجهة

---

## 📄 الترخيص

هذا المشروع طُوّر لصالح مصرف الرشيد العراقي. جميع الحقوق محفوظة.

---

**التطوير**: 2026  
**الإصدار**: 1.0.0
