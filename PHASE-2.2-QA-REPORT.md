# تقرير الجودة والاعتماد — Baba Sultan QR Menu (Phase 2.2)

**المشروع:** Baba Sultan QR Menu  
**المرجع الأساسي:** آخر نسخة فعلية على `main` (`cec6d53` — Phase 2.1)  
**الفرع المستهدف للمراجعة:** `phase-2.2-qr-stability` (دون دمج مباشر في `main` قبل المراجعة)  
**التاريخ:** 2026-12-12

---

## 1. الملفات التي تم تعديلها أو إضافتها

| الملف | نوع التغيير | الغرض |
|---|---|---|
| `site-config.json` | جديد | المصدر المركزي الوحيد لرابط الموقع `siteUrl` وإعدادات/مسارات ملفات QR |
| `qr-print.html` | محدّث | قراءة `siteUrl` ومسارات `SVG/PNG` ديناميكياً من `site-config.json` (ومع الحفاظ على قراءة رقم واتساب من `menu-data.json`) |
| `scripts/generate-qr.mjs` | محدّث | قراءة `site-config.json`، وتنفيذ منطق الحالة A (ثبات QR عند تعديل المنيو) والحالة B (اكتشاف تغيير `siteUrl` وإعادة التوليد وإصدار تنبيه إعادة الطباعة) مع تحقق `jsQR` و`pngjs` |
| `scripts/verify-qr.mjs` | جديد | التحقق المستقل من SVG وPNG (أبعاد `≥ 1200×1200` وفك الترميز الفعلي بـ `jsQR`) ومنع تكرار رابط الموقع داخل ملفات JS |
| `scripts/test-qr-stability.mjs` | جديد | اختبارات ثبات QR الـ 9 (حالات تعديل المنيو 1–8 + حالة تغيير الرابط 9) |
| `scripts/validate-menu.mjs` | محدّث | إضافة التحقق من `site-config.json` والتزام صفحة الطباعة وملفات الواجهة بمصدر الرابط الواحد |
| `scripts/test-phase2.mjs` | محدّث | قراءة الرابط الرسمي من `site-config.json` مع الاحتفاظ بجميع اختبارات Phase 2.1 الـ 15 |
| `scripts/build-site.mjs` | جديد | تجهيز مجلد النشر النهائي `_site/` النظيف والتحقق من وجود كل الملفات والصور الـ 54 وملفات QR |
| `scripts/health-check.mjs` | جديد | فحص الجاهزية المباشر بعد النشر على الرابط الرسمي (HTTP 200، عدم وجود إعادة توجيه غير متوقعة، فحص JSON، وفك QR الحي بـ `jsQR`) |
| `.github/workflows/pages.yml` | محدّث | إضافة بوابات الجودة الإلزامية قبل النشر (Node 20، `npm ci`، `lint`، `validate-menu`، `npm test`، `verify:qr`، `build`) + `health-check` بعد النشر |
| `package.json` و`package-lock.json` | محدّث / جديد | تنظيم أوامر `lint` و`validate` و`verify:qr` و`test` و`build` و`health-check` وتثبيت الاعتماديات لـ `npm ci` |
| `.gitignore` و`README.md` | جديد / محدّث | استبعاد `node_modules/` و`_site/` و`*.zip` من التتبع وتوثيق أوامر Phase 2.2 |

> **ملاحظة حماية البيانات:** لم يتم تعديل `menu-data.json` مطلقاً؛ بقيت الأقسام الستة والأصناف الـ 47 والعروض الخمسة المفعّلة (`enabled: true`) وأسعارها وصورها الـ 53 والرقم الرسمي `0618717152` (`whatsappNeedsOwnerConfirmation: false`) ونظام التخصيص المجاني كما هي.

---

## 2. الاختبارات التي تم تشغيلها ونتيجة كل اختبار

| الاختبار / البوابة | الأمر التنفيذي | النتيجة | التفاصيل |
|---|---|---|---|
| فحص البنية النحوية (Lint) | `npm run lint` | **نجح (PASS)** | فحص `server.js` وجميع ملفات `assets/js/*.js` و`scripts/*.mjs` |
| التحقق من المنيو والأصول | `node scripts/validate-menu.mjs` | **نجح (PASS)** | 6 أقسام، 47 صنفاً، 47 صورة محلية + 5 عروض + صورة عصير الفلافل، الرقم `0618717152`، و`site-config.json` |
| اختبارات القبول (Phase 2.1) | `node scripts/test-phase2.mjs` | **نجح (15/15)** | الطلب، الأحجام، التخصيص الفردي المجاني (32 صنفاً)، منع الرسوم، الرسائل الثلاثية (AR/SO/EN)، وحالتي العروض |
| اختبارات ثبات QR (Phase 2.2) | `node scripts/test-qr-stability.mjs` | **نجح (9/9)** | إثبات ثبات بايتات `PNG` و`SVG` (SHA-256) في كل تعديلات المنيو + إثبات اكتشاف تغيير `siteUrl` في الحالة B |
| التحقق من جودة QR | `npm run verify:qr` | **نجح (PASS)** | `PNG 1200×1200px`، `SVG 2315 bytes`، Quiet Zone 4، مستوى تصحيح Q، وتطابق تام مع `site-config.json` |
| البناء النهائي للنشر | `npm run build` | **نجح (PASS)** | تجهيز `_site/` مع 5 ملفات جذر + 47 صورة منيو + 5 مجموعات عروض + QR SVG/PNG |
| فحص ثبات المولد المباشر | `node scripts/generate-qr.mjs` | **نجح (CASE A)** | كشف أن QR الحالي يطابق `site-config.json` ولم يعد كتابة أو تغيير الملفات |
| الفحص المباشر للموقع المنشور | `node scripts/health-check.mjs` | **نجح (PASS)** | فحص حقيقي على GitHub Pages: HTML 200، JSON (6/47/5)، CSS/JS، فك QR الحي بـ `jsQR`، وفحص 54 صورة |
| التحقق على الخادم المحلي | `node server.js` (`http://127.0.0.1:3000`) | **نجح (200 OK)** | استجابة `200 OK` لـ `/` و`/qr-print.html` و`/menu-data.json` و`/site-config.json` والملفات الثابتة |

---

## 3. رابط QR الرسمي والرابط المستخرج بعد فك الترميز

- **الرابط الرسمي في `site-config.json`:**  
  `https://babasultanso.github.io/BabaSultan-QR-Menu/`
- **الرابط المستخرج فعلياً من `assets/qr/baba-sultan-qr.png` عبر `jsQR`:**  
  `https://babasultanso.github.io/BabaSultan-QR-Menu/` *(تطابق 100% — دقة `1200×1200px`، مستوى Q، هامش 4، خلفية `#ffffff`، وحدات `#000000`)*
- **الرابط المستخرج فعلياً من نسخة GitHub Pages المنشورة حالياً (`assets/qr/baba-sultan-qr.png`):**  
  `https://babasultanso.github.io/BabaSultan-QR-Menu/` *(تطابق 100%)*

---

## 4. إثبات أن تغييرات المنيو لا تتطلب إعادة طباعة QR (الحالة A)

أثبتت اختبارات `scripts/test-qr-stability.mjs` بالتحقق الفعلي من بصمة الملفات (`SHA-256`) وفك الترميز (`jsQR`) وعرض الواجهة (`JSDOM`) أن أياً من التغييرات التالية في `menu-data.json` **لا يغيّر QR ولا يفرض إعادة طباعته**:
1. تعديل اسم أي صنف.
2. تعديل سعر أي صنف.
3. إضافة صنف جديد.
4. حذف صنف من القائمة.
5. تغيير صورة أي صنف.
6. تبديل حالة العروض (`promotions.enabled` بين `true` و`false`).
7. تعديل خيارات التخصيص الفردية (`customization`).

السبب المعماري: رمز QR يشير حصراً إلى عنوان الموقع الثابت في `site-config.json` (`https://babasultanso.github.io/BabaSultan-QR-Menu/`) ولا يتضمن أي معرّفات للأصناف أو تواريخ أو إصدارات منيو، كما أن التطبيق يجلب أحدث `menu-data.json` تلقائياً عند كل زيارة.

---

## 5. الحالات التي تتطلب QR جديداً وإعادة طباعة (الحالة B)

يتطلب الأمر توليد QR جديداً وإعادة طباعة بطاقات الطاولات **فقط** في الحالات التالية:
1. تغيير `siteUrl` داخل `site-config.json` (مثل الانتقال إلى نطاق مخصص Custom Domain أو تغيير اسم مستخدم/مستودع GitHub).
2. تغيير مسار النشر الأساسي في GitHub Pages.

عند تشغيل `node scripts/generate-qr.mjs` بعد تغيير `siteUrl`:
- يكتشف السكربت تلقائياً أن الرمز القديم لا يطابق الرابط الجديد (ويُبطل صلاحية القديم).
- يعيد توليد `assets/qr/baba-sultan-qr.svg` و`assets/qr/baba-sultan-qr.png` للرابط الجديد ويتحقق منهما بـ `jsQR`.
- يحدّث `qr-print.html` ويُصدر ملف `QR_CHANGE_REPORT.md` لتنبيه الإدارة بإعادة الطباعة.

---

## 6. حالة GitHub Pages والمشكلات المتبقية

- **حالة GitHub Pages الحالية:** الموقع يعمل حالياً على `https://babasultanso.github.io/BabaSultan-QR-Menu/` بحالة `HTTP 200` (على آخر نشر من `main` — Phase 2.1)، وقد نجح الفحص المباشر لجميع الصفحات والأصول والصور الـ 54 وفك QR الحي بدون أي إعادة توجيه غير متوقعة.
- **ما يتبقى لإتمام الإطلاق من طرف المالك (نقاط متبقية):**
  1. بيئة التحضير الحالية لا تحتوي على مجلد `.git` أو صلاحيات دفع مباشرة إلى GitHub؛ لذا يلزم رفع ملفات المرحلة إلى فرع مستقل باسم **`phase-2.2-qr-stability`** وفتح **Pull Request** إلى `main` (وعدم الدمج في `main` قبل مراجعة التغييرات).
  2. فور دمج الـ Pull Request في `main`، سيعمل Workflow النشر المحدّث تلقائياً ويفحص جميع البوابات ثم ينشر `site-config.json` ويجري فحص الصحة المباشر `--strict-phase22` على GitHub Pages.
  3. في GitHub Repository Settings، يُنصح بتفعيل **Branch Protection** على `main` واشتراط نجاح فحص `quality-gates` قبل السماح بأي Merge مستقبلاً.
