#!/bin/bash

# سكريبت لإضافة صفحة HTML جديدة وتحديث قوائم التنقل

if [ -z "$1" ]; then
  echo "يرجى تحديد اسم الصفحة (بدون .html)"
  exit 1
fi

PAGE_NAME="$1"
PAGE_FILE="/root/anonymous-islamic/public/$PAGE_NAME.html"
JS_FILE="/root/anonymous-islamic/public/js/$PAGE_NAME.js"

# إنشاء ملف HTML جديد
echo "إنشاء $PAGE_FILE..."
cat <<HTML > "$PAGE_FILE"
<!DOCTYPE html>
<html lang="ar">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' https://cdn.jsdelivr.net https://cdnjs.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self' https://api.emailjs.com; frame-src 'none'; object-src 'none'; base-uri 'self'; form-action 'self';">
  <title>$PAGE_NAME - Anonymous Islamic</title>
  <link rel="stylesheet" href="/css/main.css">
  <script src="https://cdn.jsdelivr.net/npm/@emailjs/browser@3/dist/email.min.js"></script>
</head>
<body>
  <header class="header">
    <div class="container">
      <div class="logo">
        <img src="/images/logo.png" alt="Logo">
        <h1>Anonymous Islamic</h1>
      </div>
      <nav class="navbar">
        <ul>
          <li><a href="/index.html">الرئيسية</a></li>
          <li><a href="/articles.html">المقالات</a></li>
          <li><a href="/news.html">أخبار المقاومة</a></li>
          <li><a href="/about.html">من نحن</a></li>
          <li><a href="/contact.html">اتصل بنا</a></li>
          <li><a href="/report.html">قدم بلاغًا</a></li>
          <li><a href="/$PAGE_NAME.html" class="active">$PAGE_NAME</a></li>
        </ul>
      </nav>
      <div class="auth-buttons">
        <a href="/join.html" class="btn register-btn">انضم إلينا</a>
      </div>
    </div>
  </header>

  <main class="main-content">
    <section class="$PAGE_NAME-section">
      <div class="container">
        <h2>$PAGE_NAME</h2>
        <p>محتوى الصفحة الجديدة هنا...</p>
      </div>
    </section>
  </main>

  <footer class="footer">
    <div class="container footer-content">
      <div class="footer-section">
        <h4>Anonymous Islamic</h4>
        <p>منصة للمقاومة الإلكترونية، نرفع راية الحق وندافع عن قضايا الأمة بكل قوة.</p>
      </div>
      <div class="footer-section">
        <h4>روابط سريعة</h4>
        <ul>
          <li><a href="/index.html">الرئيسية</a></li>
          <li><a href="/articles.html">المقالات</a></li>
          <li><a href="/news.html">أخبار المقاومة</a></li>
          <li><a href="/about.html">من نحن</a></li>
          <li><a href="/report.html">قدم بلاغًا</a></li>
          <li><a href="/$PAGE_NAME.html">$PAGE_NAME</a></li>
        </ul>
      </div>
      <div class="footer-section">
        <h4>تواصل معنا</h4>
        <p>البريد الإلكتروني: contact@anonymous-islamic.net</p>
        <p>للبلاغات: report@anonymous-islamic.net</p>
        <div class="social-links">
          <a href="#"><img src="/images/telegram.png" alt="Telegram"></a>
          <a href="#"><img src="/images/signal.png" alt="Keybase"></a>
          <a href="#"><img src="/images/tor.png" alt="Tor"></a>
        </div>
      </div>
    </div>
    <div class="footer-bottom">
      <p>© 2025 Anonymous Islamic. جميع الحقوق محفوظة.</p>
      <p class="disclaimer">هذا الموقع لأغراض المقاومة والتوعية فقط.</p>
    </div>
  </footer>

  <script src="/js/$PAGE_NAME.js"></script>
</body>
</html>
HTML

# إنشاء ملف JavaScript جديد
echo "إنشاء $JS_FILE..."
cat <<JS > "$JS_FILE"
document.addEventListener('DOMContentLoaded', function() {
  // إضافة وظائف ديناميكية لصفحة $PAGE_NAME
});
JS

# تحديث قوائم التنقل في جميع ملفات HTML
echo "تحديث قوائم التنقل لتضمين $PAGE_NAME..."
for html_file in "/root/anonymous-islamic/public"/*.html; do
  if ! grep -q "<li><a href=\"/$PAGE_NAME.html\"" "/root/anonymous-islamic/public/send-report.html"; then
    sed -i "/<nav class=\"navbar\">/,/<\/nav>/ s|<ul>|<ul>\n          <li><a href=\"/$PAGE_NAME.html\"$([[ $html_file == *$PAGE_NAME.html ]] && echo ' class=\"active\"')>$PAGE_NAME</a></li>|" "/root/anonymous-islamic/public/send-report.html"
    sed -i "/<h4>روابط سريعة<\/h4>/,/<\/ul>/ s|<ul>|<ul>\n          <li><a href=\"/$PAGE_NAME.html\">$PAGE_NAME</a></li>|" "/root/anonymous-islamic/public/send-report.html"
  fi
done

echo "تم إنشاء الصفحة $PAGE_NAME بنجاح!"
echo "لتشغيل السكريبت مرة أخرى: bash $0 <اسم_الصفحة>"
chmod +x "$0"
