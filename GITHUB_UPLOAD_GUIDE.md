# رفع الموقع على GitHub Pages — Windows

المستودع `babasultanso/BabaSultan-QR-Menu` كان فارغاً عند آخر فحص. حزمة المشروع جاهزة، لكن اتصال GitHub المستخدم في جلسة المساعدة رفض عمليات الكتابة (HTTP 403)، لذلك يلزم تنفيذ أول رفع من حساب GitHub الخاص بالمالك.

## الطريقة الأسهل: GitHub Desktop

1. ثبّت GitHub Desktop من https://desktop.github.com/ ثم سجّل الدخول بحساب `babasultanso`.
2. اختر **File → Clone repository**، ثم اختر `BabaSultan-QR-Menu`، أو أدخل رابط المستودع:
   `https://github.com/babasultanso/BabaSultan-QR-Menu.git`
3. فك ضغط حزمة المشروع `BabaSultan-QR-Menu-Online-Images.zip`.
4. انسخ محتويات المجلد `BabaSultan-QR-Menu` إلى المجلد المحلي الذي أنشأه GitHub Desktop للمستودع. وافق على استبدال الملفات عند السؤال. تأكد من نسخ المجلد المخفي `.github` وملف `.nojekyll` أيضاً.
5. في GitHub Desktop، اكتب ملخصاً مثل `Publish Baba Sultan QR Menu V2`، ثم اضغط **Commit to main** وبعدها **Push origin**.
6. افتح المستودع على GitHub ثم **Settings → Pages**، واجعل **Source** هو **GitHub Actions**.
7. افتح تبويب **Actions** وتأكد من نجاح `Deploy Baba Sultan QR Menu`.
8. بعد نجاحه افتح: `https://babasultanso.github.io/BabaSultan-QR-Menu/` من الهاتف.

## ملاحظات

- لا تحتاج إلى Firebase أو POS أو API أو قاعدة بيانات.
- الصور المرجعية تحمل روابط خارجية إلى Wikimedia Commons وتحتاج اتصالاً بالإنترنت.
- العروض الترويجية مخفية افتراضياً. لا تغيّر `promotions.enabled` إلى `true` إلا عندما تريد عرضها للعملاء.
- لا تطبع QR النهائي قبل التأكد من أن رابط GitHub Pages يفتح على هاتف فعلي.
