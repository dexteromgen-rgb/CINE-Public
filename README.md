# CINE 🎬

<div align="center">

**CINE** — تطبيق اكتشاف وتنظيم الأفلام والمسلسلات
A movie & series discovery and organisation app.

Expo SDK 58 · React Native 0.88 · React 19.3 · TypeScript · Expo Router · Tauri Desktop

</div>

---

## ما هو CINE؟ / What is CINE?

**بالعربية:** CINE ليس منصة بث — بل تطبيق لاكتشاف الأفلام والمسلسلات وتنظيمها. يتصل بمصدر الفهرس الخاص بك، يعرض المحتوى بواجهة سينمائية سوداء أحادية اللون، يشغّل الفيديو داخل التطبيق، ويسمح بتنزيل الحلقات والأفلام للمشاهدة دون اتصال. يدعم العربية (RTL) والإنجليزية بالكامل، ويعمل على أندرويد وأندرويد TV و iOS والويب وأجهزة الكمبيوتر (Windows / macOS / Linux).

**English:** CINE is not a streaming platform — it is a movie & series discovery and organisation app. It connects to your own catalogue source, presents content in a cinematic dark-black monochrome interface, plays video in-app, and lets you download movies and episodes for offline viewing. Fully bilingual (Arabic RTL / English), running on Android, Android TV, iOS, web and desktop.

---

## المزايا الرئيسية / Key Features

| الميزة Feature | الوصف Description |
|---|---|
| 🏠 **الرئيسية Hero** | بانر إضافات جديدة متحرك (آخر 12 إضافة من الأفلام والمسلسلات مرتبة بتاريخ الإضافة الفعلي) مع تمرير أفقي ناعم ومؤشرات صفحات |
| 🔍 **البحث** | بحث فوري محلي بالأفلام والمسلسلات معاً مع ترتيب بالصلة وسجل بحث |
| 📚 **المكتبة** | استعراض التصنيفات (18 تصنيف) مع فلترة: الترتيب، أقل تقييم، العقد |
| 🎞️ **التفاصيل** | صفحة تفاصيل سينمائية: خلفية، تصنيفات، نظرة عامة، مواسم وحلقات، أفلام مشابهة |
| ▶️ **المشغّل** | مشغّل سينمائي: سرعات 0.5×–2×، ترجمات وصوت، تكبير بالقرص (1×↔1.5×)، سحب للبحث ±10 ثواني، أزرار بدون إطارات |
| ⬇️ **التنزيلات** | تنزيل حقيقي قابل للإيقاف/الاستكمال مع إشعارات وتشغيل محلي بدون إنترنت |
| 🕘 **سجل المشاهدة** | استكمال من حيث توقفت، صور مصغّرة للحلقات، حذف وتنظيم |
| 🔄 **التحديثات** | نظام تحديث حقيقي عبر Cloudflare: فحص، ملاحظات إصدار، تحقق SHA-256، تثبيت |
| 🌐 **لغتان** | عربي (RTL كامل) وإنجليزي مع تبديل فوري |
| 📳 **الهaptic** | اهتزاز خفيف عند تبديل التابات على أجهزة اللمس |

---

## الشاشات / Screens

```
┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐
│   Home 🏠   │  │  Search 🔍  │  │  Library 📚 │  │ Profile 👤  │
│ Hero banner │  │ فوري + سجل  │  │  تصنيفات    │  │ سجل/تحميلات │
│ أقسام محتوى │  │ نتيجة مختلطة│  │  + فلترة    │  │ + إعدادات   │
└─────────────┘  └─────────────┘  └─────────────┘  └─────────────┘
    شريط تابات عائم زجاجي (Floating Liquid Glass capsule tab bar)
```

- **تسجيل الدخول:** بوابة أنيقة بحقول معنونة، تحقق لكل حقل، إظهار/إخفاء كلمة المرور، ومعالجة كاملة للوحة المفاتيح (الحقل لا يختفي خلفها أبداً).
- **الإعدادات:** اللغة، المظهر (أسود داكن)، التخزين والكاش، وتحديثات التطبيق — كلها بأيقونات وعناوين قصيرة.

---

## نظام التحديثات / Update System (حقيقي 100%)

1. **المصدر الرسمي:** `https://cine-updates.talaali.workers.dev/updates.json`
   - Worker على Cloudflare يقرأ `manifest.json` من حاوية R2 — **رقم الإصدار متغيّر** ويُعدّل برفع ملف JSON فقط، بدون تعديل أي كود.
2. **حزم الإصدارات:** في R2 (`cine-releases`) — رابط ثابت دائم عبر HTTPS.
3. **داخل التطبيق:** الإعدادات → تحديثات التطبيق → زر فحص حقيقي:
   - يقارن الإصدار المثبت مع الأحدث (semver + رقم البناء).
   - عند وجود إصدار أحدث: بطاقة تعرض الرقم، التاريخ، الحجم، وملاحظات الإصدار (ميزات/تحسينات/إصلاحات/توافق).
   - أندرويد: تحميل APK قابل للاستكمال + تحقق SHA-256 + تسليم لمثبّت النظام.
   - iOS: فتح App Store الرسمي. الديسكتوب: فتح المثبّت.
   - **لا حالات ملفّقة**: أي فشل اتصال يظهر بصدق، ولا يوجد تثبيت صامت.
4. **نشر إصدار جديد = خطوتان:** رفع الـ APK على R2 + تحديث `manifest.json`.

---

## البنية التقنية / Architecture

```
app/                    Expo Router (شاشات ومسارات)
src/
  api/starnet.ts        اتصال API الفهرس (مصادقة بكوكيز)
  cache/                كاش JSON سجلات فقط (فهرس/تفاصيل/سجل) — لا كاش صور
  components/
    home/               الرئيسية + HeroBanner + بوسترات
    player/             المشغّل السينمائي
    downloads/          أزرار وأنيميشن التحميل
    settings/           قسم تحديثات التطبيق
    auth/               شاشة الدخول
  data/catalogue.tsx    حالة الفهرس المركزية (Context)
  downloads/            مدير التنزيلات الحقيقي (pause/resume/cancel)
  feedback/haptics.ts   اهتزاز التابات (أجهزة لمس فقط)
  i18n/                 عربي/إنجليزي
  theme/tokens.ts       نظام التصميم المركزي
  updates/              نظام التحديثات (فحص + تحميل APK آمن)
src-tauri/              غلاف الديسكتوب (Tauri 2)
```

### هوية التصميم / Design Identity
**Dark Black Monochrome + Liquid Glass**: طبقات سود #050505→#1A1A1A، نص أبيض #F5F5F5، رمادي #B8B8B8 للتفاعل. الزجاج عبر `expo-glass-effect` (iOS 26) و `expo-blur` (أندرويد/ iOS أقدم) و `backdrop-filter` (ويب). كل المكونات تقرأ من `src/theme/tokens.ts` فقط — لا ألوان ثابتة خارج الأعمال الفنية.

---

## التشغيل المحلي / Development

```bash
npm install          # تثبيت الحزم
npm start            # خادم Expo
npm run android      # أندرويد
npm run ios          # iOS
npm run web          # ويب (وواجهة Tauri)
npm run proxy        # بروكسي محلي للفهرس (localhost:8787)
npm run typecheck    # tsc --noEmit
npm run lint         # expo lint
npm run export:web   # تصدير الويب
```

- **متغير TV:** `CINE_TV=1` يبني نسخة Android TV منفصلة (`com.cine.tv`) أفقية مع دعم D-pad.
- **الديسكتوب:** `src-tauri` يبني NSIS/MSI (Windows)، DMG (macOS)، AppImage/deb (Linux).

---

## البناء والنشر / Build & Release

- **GitHub Actions:** ثلاث سير عمل — `Build CINE Android APK` (بجانل debug-signed للتجربة)، `Build CINE TV APK`، `Build CINE Desktop`.
- **الإصدارات:** GitHub Releases (مثال: `v0.2.0`) + رفع الحزم على R2.
- **قاعدة الاحتفاظ:** آخر **3 إصدارات** فقط في R2، والأقدم يُحذف.

---

## الاختبارات / Testing

يتم تشغيلها على كل تغيير وتوثيقها في `CINE_MASTER_PLAN.md`:

- `npm run typecheck` (strict) — ✅ صفر أخطاء
- `npm run lint` — ✅ لا تحذيرات جديدة (13 خطأ قديمة موثقة في PlayerScreen)
- `npx expo export --platform web` — ✅
- فحص حي لمصدر التحديثات (HTTP 200) — ✅
- ⚠️ سلوك اللمس/الهaptic/الكيبورد على الأجهزة الحقيقية يحتاج اختبار المالك على الهاتف.

---

## الملف المرجعي / Source of Truth

📄 **`CINE_MASTER_PLAN.md`** — الملف الوحيد للمواصفات والقرارات وحالة المراحل. لا تُنشئ أي ملف مواصفات آخر.

---

<div align="center">
Made with a projectionist's care 🎞️ — CINE
</div>
