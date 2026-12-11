# Menu V2 QA Report — 2026-12-10

## Passed

- `node scripts/validate-menu.mjs` — passed.
- `node --check assets/js/app.js` — passed.
- `menu-data.json` parses successfully.
- Exact structure checked: 6 categories, 47 menu items, 5 separate promotions.
- Owner-confirmed prices and size prices validated against Menu V2.
- Qaaro = watermelon, Furalaato = papaya drink, Batiiq = melon are preserved.
- Promotions remain hidden because `promotions.enabled` is `false`.
- 13 menu items now have online illustrative image references; three promotional cards have image references (Macsoub, Macsoub Malaki and Falafel). Falafel's offer card also includes a separate natural-juice reference image.
- Image credits and licences are listed in `IMAGE_SOURCES.md` and `image-credits.html`.
- Items without a suitable matching stock photo retain placeholders. In particular, no mismatched photo was assigned to Cudka + Malawax + Caano Macan or Sausage Sawayad.
- Source inspection: no Firebase, Firestore, POS, order, cart, payment, or external API integration. The only remote resources are static image files hosted by Wikimedia Commons.

## Not yet verified

- External image loading from the customer's network still needs a real mobile-browser check; this environment could not complete a full Chromium navigation within the test window.
- GitHub push and GitHub Pages deployment remain blocked: the GitHub integration previously rejected content writes with HTTP 403. The repository is still empty and no deployment run exists.
- No QR code is issued until public deployment succeeds and its final URL is confirmed.

## Important photo note

The online stock/reference photographs are not photographs of Baba Sultan's own food and are visibly labelled as illustrative in the menu. They should be replaced with restaurant photography when available, especially for the Cudka meal and Sausage Sawayad promotion where a precise matching photo was not found.

## Deployment note

This is a locally prepared project package. Do not treat it as deployed until the repository contains the files, the Pages workflow succeeds, and the public URL is checked on a phone.

## Owner clarification update — 2026-12-09

- Batiiq confirmed as a type of melon. Arabic name `شمام`, English name `Melon`, Somali source spelling `Batiiq` retained.


## إصلاح المعاينة المحلية
- السبب: فتح `index.html` مباشرة عبر `file://` يمنع بعض المتصفحات من جلب `menu-data.json` بواسطة Fetch API.
- الإصلاح: إضافة `START-MENU.bat` و`START-MENU.ps1` لتقديم الملفات عبر خادم HTTP محلي على 127.0.0.1.
- تحسين رسالة الفشل: عند فتح `file://` تظهر تعليمات تشغيل START-MENU.bat بدلاً من رسالة عامة.
- تم فحص صياغة `app.js` وملف التحقق، وصحة JSON (6 أقسام، 47 صنفاً، 5 عروض مخفية).
- تحقق HTTP محلي ببايثون من استجابة index.html وmenu-data.json وstyle.css وapp.js: 200 OK.
- ملاحظة: لم يُنفذ PowerShell launcher داخل Windows في بيئة البناء هذه؛ يفترض اختباره على جهاز Windows عند أول تشغيل.


## Promotion visibility control

- `renderMenu()` checks `data.promotions?.enabled === true` before adding the offers navigation link or promotional section.
- With `enabled: false`, customers receive neither the promotions section nor its navigation link.
- With `enabled: true`, existing promotion records render in the menu without copying or moving them.
- Added `PROMOTIONS-CONTROL-AR.md` with the owner's exact show/hide steps.
- The flag is changed by a repository editor and deployed through GitHub Pages; no public-facing admin toggle was added.
