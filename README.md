# Baba Sultan QR Menu — Menu V2

موقع إلكتروني مستقل لعرض قائمة طعام مطعم **Baba Sultan** بثلاث لغات (العربية، الصومالية، الإنجليزية). مبني باستخدام HTML وCSS وJavaScript وملف بيانات محلي واحد `menu-data.json`.

## المرجع المعتمد

- المرجع الحالي: **P-04 — Menu V2**.
- مقاس مرجع التصميم الجداري: **110 × 116 سم**.
- استبدلت هذه النسخة بيانات المنيو السابقة بالكامل بستة أقسام و47 صنفاً.
- الأسعار داخل الأقسام الستة أُدخلت كما أكدها المالك في 2026-12-09.
- الترجمات العربية والإنجليزية مقترحة وما زالت قابلة للمراجعة؛ الأسماء الصومالية الأصلية محفوظة.

## محتويات المنيو

1. Cuntooyinka Waaweyn
2. Digaag & Kabaab
3. Quraac iyo Casari
4. Cunto Fudud
5. Cabbitaan Dabiici ah
6. Sultan Cheek

ملاحظات حفظ المصدر:

- `Bariis Hilib (Issaar)` محفوظ بالاسم والسعر $1.00.
- يستخدم `Malawax` دائماً، ولا يظهر التصحيح القديم `Mulwax`.
- `Qaaro` يعني Watermelon / بطيخ.
- التهجئة المعتمدة هي `Furalaato`، ومشروبه أساسه البابايا.
- `Batiiq` يعني نوعاً من الشمام؛ الترجمة العربية `شمام` والإنجليزية `Melon`، والاسم الصومالي الأصلي محفوظ.
- `Buur` مؤكد من المالك على أنه Bakhumri (باخومري).
- `Lug Broast` و`Chicken Broast` صنفان منفصلان. لا تُعرض مكوناتهما في نص بطاقة المنيو.
- `Falafel` له عرض السندويش، و`Falafel Ukun` له عرض الفطيرة. لا يُعرض أي منهما كطبق فلافل منفصل.

## العروض الترويجية — منفصلة ومفعّلة حالياً بقرار المالك

توجد خمسة عروض في `menu-data.json` تحت `promotions.items`، وهي معتمدة ومفعّلة حالياً (`promotions.enabled: true`):

```json
"promotions": {
  "enabled": true
}
```

لإخفاء العروض مؤقتاً، غيّر القيمة إلى `false` ثم انشر التحديث؛ ولإعادة تفعيلها أعدها إلى `true`. يستمر النظام والتحقق الآلي في قبول الحالتين (`true` و`false`). عند الإخفاء، لا يظهر رابط قسم العروض ولا محتواه للعميل.

العروض المسجلة:

| العرض | السعر العادي | سعر العرض |
|---|---:|---:|
| Macsoub | $2.00 | $1.50 |
| Macsoub Malaki | $4.00 | $3.00 |
| Cudka + Malawax + Caano Macan | $2.50 | $1.75 |
| Sausage Sawayad | غير محدد | $1.50 |
| Falafel | غير محدد | $0.85 |

لا يُخمن سعر عادي للعرضين الرابع والخامس. لكل عرض صورة توضيحية محلية مستقلة داخل `assets/images/promotions/`. الصور مولدة بالذكاء الاصطناعي لأغراض العرض فقط، وليست صوراً فعلية لأطباق المطعم.

متطلبات الصور المحفوظة:

- Macsoub وMacsoub Malaki لهما تكوينان بصريان مختلفان.
- وجبة Cudka: قطع لحم صغيرة مقطعة لا لحم مفروم، Malawax طري ومرن لا مقرمش، وحليب مكثف في وعاء صغير مستقل.
- Sausage Sawayad: فطيرة Sawayad واضحة ومحشوة بالسجق، مع بطاطس مقلية وعصير طبيعي؛ ليست سندويشاً عادياً.
- عرض Falafel: الفلافل داخل الفطيرة، مع عصير طبيعي، ولا تظهر كرات منفصلة أو طبق فلافل.

## استقلال المشروع ونظام الطلب والتخصيص عبر WhatsApp (المرحلة 2.1)

المشروع مستقل تماماً عن Baba Sultan POS/ERP ولا يستخدم Firebase أو أي قاعدة بيانات خلفية أو بوابات دفع. بيانات القائمة وإعدادات التواصل تُقرأ محلياً من `menu-data.json` فقط:

- **نظام الطلب عبر WhatsApp**: زر "اطلب الآن" لكل صنف، اختيار الأحجام للمشروبات (`Yar/Weyn`, `صغير/كبير`, `Small/Large`)، تعديل الكميات وحذف الأصناف، نافذة تفاصيل الصنف، ملاحظات العميل، حفظ المسودة محلياً في `localStorage` مع إعادة حساب الأسعار من `menu-data.json`، وتجهيز رسالة منظمة عبر `URLSearchParams` تفتح `https://wa.me/` فقط بعد مراجعة العميل وتأكيد الإرسال.
- **نظام التخصيص المجاني لكل صنف (`customization`)**: يحدد كل صنف خياراته الخاصة المناسبة لمكوناته فقط داخل `menu-data.json` مجاناً (`additionalPrice: 0`) دون أي قائمة عامة موحدة للأطعمة ودون فرض اختيارات افتراضية عند فتح النافذة. يدعم الاختيار المفرد (Radio) والمتعدد (Checkbox)، ويحتفظ بالاختلافات في أسطر مستقلة داخل السلة مع إمكانية تعديل الخيارات مباشرة من ملخص الطلب.
- **رقم WhatsApp الرسمي المعتمد**: الرقم الرسمي المعتمد من المالك هو **`0618717152`** (`252618717152` — `https://wa.me/252618717152`) ومخزن مركزياً في `menu-data.json` تحت `meta.contact` مع `whatsappNeedsOwnerConfirmation: false`. الرقم التاريخي `0614891115` متقاعد ولا يُستخدم في أي رابط تشغيلي.

## رمز QR الرسمي وثباته طويل الأمد (Phase 2.2)

- `site-config.json`: المصدر المركزي الوحيد لرابط الموقع الرسمي (`siteUrl`) ومسارات/مواصفات QR، دون تكرار رقم واتساب الذي يظل حصرياً في `menu-data.json -> meta.contact`.
- رمز QR يشير إلى عنوان الموقع الثابت فقط وليس إلى `menu-data.json`؛ لذا أي تعديل على الأصناف أو الأسعار أو الصور أو العروض أو التخصيص **لا يغيّر QR ولا يتطلب إعادة طباعته** (الحالة A).
- عند تغيير `siteUrl` في `site-config.json` فقط (الحالة B)، يكتشف `scripts/generate-qr.mjs` التغيير ويعيد توليد `SVG/PNG` ويحدّث `qr-print.html` ويصدر تنبيه إعادة الطباعة (`QR_CHANGE_REPORT.md`).
- `assets/qr/baba-sultan-qr.svg`: رمز QR متجه للطباعة بجودة مثالية.
- `assets/qr/baba-sultan-qr.png`: صورة عالية الدقة (`1200×1200`) مع خلفية بيضاء وQuiet Zone صحيحة (4 وحدات ومستوى تصحيح Q).
- `qr-print.html`: صفحة طباعة مستقلة للطاولات وواجهة المطعم تقرأ الرابط ومسارات QR من `site-config.json` ورقم واتساب من `menu-data.json`.

## تشغيل محلي

يتطلب الموقع خادماً محلياً بسيطاً لأن JavaScript يقرأ ملف JSON باستخدام `fetch`.

```bash
npm start
# أو من مجلد المشروع:
python3 -m http.server 8000
```

افتح `http://localhost:3000/` (عند استخدام `npm start`) أو `http://localhost:8000/` في المتصفح.

## إضافة صنف جديد

افتح `menu-data.json` وأضف كائناً داخل مصفوفة `items`. لا يلزم تعديل التصميم أو `app.js` إذا كان الصنف يستخدم نوع سعر ثابت أو أحجاماً.

### نموذج صنف بسعر ثابت

```json
{
  "id": "new-unique-id",
  "categoryId": "light-bites",
  "sourceName": "Magaca asalka ah",
  "name": {
    "ar": "اسم الصنف بالعربية",
    "so": "Magaca Soomaaliga",
    "en": "English name"
  },
  "description": {
    "ar": "وصف الصنف",
    "so": "Sharaxaadda",
    "en": "Item description"
  },
  "pricing": {
    "type": "fixed",
    "amount": 1.25,
    "currency": "USD",
    "needsConfirmation": false
  },
  "image": "./assets/images/menu/new-unique-id.webp",
  "available": true,
  "sortOrder": 100
}
```

### نموذج مشروب بحجمين

```json
{
  "id": "new-drink",
  "categoryId": "natural-drinks",
  "sourceName": "Magaca cabitaanka",
  "name": { "ar": "اسم المشروب", "so": "Magaca", "en": "Drink name" },
  "description": { "ar": "الوصف", "so": "Sharaxaad", "en": "Description" },
  "pricing": {
    "type": "sizes",
    "currency": "USD",
    "needsConfirmation": false,
    "sizes": [
      { "id": "small", "label": { "ar": "صغير", "so": "Yar", "en": "Small" }, "amount": 0.25, "needsConfirmation": false },
      { "id": "large", "label": { "ar": "كبير", "so": "Weyn", "en": "Large" }, "amount": 0.50, "needsConfirmation": false }
    ]
  },
  "image": "./assets/images/menu/new-drink.webp",
  "available": true,
  "sortOrder": 100
}
```

### إضافة عرض جديد أو تشغيل العروض

- العروض منفصلة عن قائمة `items` داخل `promotions.items`.
- لا يظهر أي عرض عند `promotions.enabled: false`.
- فعّل العرض بتغيير القيمة إلى `true` فقط بعد مراجعة بياناته وصوره.
- `regularPrice` يمكن أن يكون `null` عندما لا يكون السعر العادي محدداً؛ لا تضع سعراً تقديرياً.

## اللغات

- العربية: RTL.
- الصومالية والإنجليزية: LTR.
- جميع عناصر الطلب والبحث والتصفية والـ Modal ورسائل WhatsApp تدعم اللغات الثلاث بالكامل دون تسرب نصوص إنجليزية عند تفعيل العربية أو الصومالية.

## الاختبارات وبوابات الجودة

من مجلد المشروع شغّل:

```bash
npm run lint
node scripts/validate-menu.mjs
npm test
npm run verify:qr
npm run build
npm run health-check
```

يتحقق هذا المسار (وهو نفسه المطبق في `.github/workflows/pages.yml` قبل النشر) من الأقسام الستة، وعدد الأصناف الـ47، وصحة الأسعار والأحجام، وفحص الدجاج والتفريق بين الأصناف المتقاربة، ونظام التخصيص المجاني لكل صنف (`additionalPrice: 0`)، واعتماد الرقم الرسمي `0618717152`، وتوليد رسائل WhatsApp باللغات الثلاث، وحالتي العروض (`true` / `false`)، وفك تشفير رمز QR فعلياً من ملف PNG عبر `jsQR`، وإثبات ثبات QR عند تعديل المنيو (Case A) واكتشاف تغيير `siteUrl` (Case B)، ثم فحص الرابط الحي بعد النشر.

## GitHub Pages

المستودع: <https://github.com/babasultanso/BabaSultan-QR-Menu>

الرابط المتوقع: <https://babasultanso.github.io/BabaSultan-QR-Menu/>

يوجد ملف النشر `.github/workflows/pages.yml`. بعد رفع الملفات إلى `main`، افتح:

`Settings → Pages → Build and deployment → Source → GitHub Actions`

ثم راقب صفحة `Actions` حتى ينجح نشر `Deploy Baba Sultan QR Menu`. لا يُعلن عن النشر أو يعتمد QR قبل التأكد من نجاح سير العمل وفتح الرابط من هاتف فعلي.


## الصور التوضيحية المحلية

- توجد 47 صورة WebP مستقلة للأصناف الـ47 داخل `assets/images/menu/`.
- توجد 5 صور WebP مستقلة للعروض داخل `assets/images/promotions/`.
- أسماء ملفات الصور مطابقة لمعرّفات الأصناف والعروض، ولا توجد ملفات صور مكررة بين الأصناف.
- الصور مولدة بالذكاء الاصطناعي لأغراض العرض فقط، وليست صوراً فعلية لوجبات Baba Sultan.
- الصور الأساسية محلية ولا تحتاج اتصالاً بالإنترنت. يوجد مصدر Wikimedia واحد إضافي لصورة عصير ضمن معرض عرض الفلافل، وتفاصيله في `IMAGE_SOURCES.md` وصفحة `image-credits.html`.
- يجب مراجعة أي صورة قبل اعتمادها تجارياً؛ الوصف المكتوب للصنف هو المرجع لمكونات المنيو الفعلية.

## تشغيل المعاينة على Windows (مهم)

لا تفتح `index.html` بالنقر المزدوج؛ تحميل `menu-data.json` باستخدام `fetch()` قد يُمنع من المتصفح عند استخدام `file://`، فتظهر الواجهة الرئيسية دون الأقسام.

1. استخرج ملف ZIP بالكامل.
2. افتح مجلد `project` المستخرج.
3. انقر مرتين على `START-MENU.bat`.
4. سيفتح المتصفح تلقائياً على عنوان محلي مثل `http://127.0.0.1:8765/`.
5. اترك نافذة PowerShell مفتوحة أثناء استخدام المعاينة؛ أغلقها لإيقاف الخادم.

يعتمد المشغل على Windows PowerShell المرفق مع Windows ولا يتصل بأي POS أو قاعدة بيانات. صور الأصناف والعروض الأساسية محفوظة محلياً، لذلك لا تحتاج إلى اتصال إنترنت لتحميلها.
