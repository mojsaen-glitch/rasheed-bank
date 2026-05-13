# 🚀 دليل البدء السريع - مصرف الرشيد

## في 5 دقائق فقط!

### الخطوة 1: قاعدة البيانات (دقيقتان)

1. اذهب إلى https://supabase.com وسجّل دخول
2. اضغط **"New project"** → امنحه اسماً (مثل: `rasheed-bank`) وكلمة مرور قوية
3. انتظر دقيقة حتى يجهز المشروع
4. اذهب إلى **SQL Editor** (من القائمة اليسرى)
5. اضغط **"New query"** → الصق محتوى `database/schema.sql` بالكامل → اضغط **Run**
6. ✅ ستظهر رسالة "Success" - قاعدة البيانات جاهزة

### الخطوة 2: جلب مفاتيح Supabase

من **Project Settings → API**:
- انسخ **Project URL** (يبدأ بـ `https://`)
- انسخ **service_role** key (في قسم "Project API keys")
- انسخ **anon** public key

### الخطوة 3: تشغيل الخادم (دقيقتان)

افتح Terminal وانفّذ:

```bash
cd backend
npm install
```

أنشئ ملف `.env` (يمكن نسخه من `.env.example`):

```env
PORT=3000
HOST=0.0.0.0
NODE_ENV=development
JWT_SECRET=change-me-to-random-string-min-32-chars
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_KEY=eyJhbGc...your-service-key
SUPABASE_ANON_KEY=eyJhbGc...your-anon-key
ALLOWED_ORIGINS=http://localhost:5500,http://127.0.0.1:5500
```

ثم شغّل:
```bash
npm run dev
```

✅ ستظهر رسالة: `Server listening on http://0.0.0.0:3000`

### الخطوة 4: تشغيل الموقع (دقيقة واحدة)

في Terminal جديد:

```bash
cd frontend
npx http-server -p 5500 -c-1
```

افتح المتصفح على:
- 🌐 **الموقع**: http://localhost:5500
- 🛠️ **لوحة التحكم**: http://localhost:5500/../admin/index.html

**أو اسهل:** افتح المجلد كله في VS Code واستخدم Live Server.

### الخطوة 5: تسجيل الدخول للوحة التحكم

- **المستخدم**: `admin`
- **كلمة المرور**: `Admin@123`

سيُطلب منك تغيير كلمة المرور فوراً (مهم للأمان).

---

## ⚡ نشر على Production

### الباك إند (Render / Railway / DigitalOcean):
1. ارفع مجلد `backend` لـ GitHub
2. اربطه بـ Render أو Railway
3. أضف متغيرات البيئة من `.env`
4. سيشغّل `npm run build && npm start` تلقائياً

### الواجهة + لوحة التحكم (Vercel / Netlify):
1. ارفع مجلدي `frontend` و `admin` كموقع ثابت (Static Site)
2. في ملفات JS، عدّل `API_BASE` ليشير لرابط الباك إند الإنتاجي

### تعديل CORS:
في الباك إند، أضف نطاق الإنتاج في `.env`:
```
ALLOWED_ORIGINS=https://your-domain.com,https://admin.your-domain.com
```

---

## 🆘 حل المشاكل الشائعة

### "Cannot connect to Supabase"
- تأكد من `SUPABASE_URL` صحيح (يبدأ بـ `https://`)
- تأكد من `SUPABASE_SERVICE_KEY` (وليس `anon` key)

### "CORS error" في المتصفح
- تأكد من `ALLOWED_ORIGINS` في `.env` يتضمن عنوان الواجهة

### "Cannot login"
- تأكد من تنفيذ `schema.sql` كاملاً
- جدول `users` يجب أن يحتوي صف واحد على الأقل (admin)

### الأرقام تظهر بالإنجليزية بدل العربية
- هذا طبيعي في بعض المتصفحات
- يمكن تغيير `toLocaleString` في `frontend/js/app.js`

---

## 📁 الملفات الأساسية للتعديل

| تريد تغيير | عدّل |
|-----------|------|
| الألوان | `frontend/css/style.css` و `admin/css/admin.css` (متغيرات `:root`) |
| الشعار | استبدل عنصر `.logo-mark` في `js/includes.js` |
| بيانات الاتصال | لوحة التحكم → الإعدادات |
| الأخبار والمحتوى | لوحة التحكم → الأقسام المختلفة |
| الفروع | لوحة التحكم → الفروع |
| نموذج الطلبات | `frontend/requests.html` |

---

## 🎓 معلومات إضافية للمطور

- **API Base URL**: `http://localhost:3000/api/v1`
- **رقم الطلب**: يُولّد تلقائياً بصيغة `RB<السنة><6 أرقام>` مثل `RB25000001`
- **التحقق من البيانات**: Zod في جميع routes
- **الترقيم**: pagination بـ `?page=1&limit=20`
- **التصفية**: `?status=pending&type=loan`
- **البحث**: `?search=query`

---

✨ **استمتع باستخدام المشروع!**
