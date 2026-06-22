#!/bin/bash

# سكريبت لإضافة مقال أو خبر جديد إلى articles.json أو news.json مع دعم محتوى طويل

# التحقق من المدخلات
if [ -z "$1" ] || [ -z "$2" ]; then
  echo "الاستخدام: $0 <article|news> <اسم_الملف_بدون_json>"
  exit 1
fi

CONTENT_TYPE="$1"
FILE_NAME="$2"
if [ "$CONTENT_TYPE" = "news" ]; then
  JSON_FILE="/root/anonymous-islamic/public/data/news.json"
else
  JSON_FILE="/root/anonymous-islamic/public/data/${CONTENT_TYPE}s.json"
fi
FULL_CONTENT_DIR="/root/anonymous-islamic/public/data/${CONTENT_TYPE}s/full"
IMAGES_DIR="/root/anonymous-islamic/public/images/${CONTENT_TYPE}s"
DEFAULT_IMAGE="/images/${CONTENT_TYPE}s/placeholder.jpg"

# التحقق من وجود jq
if ! command -v jq >/dev/null 2>&1; then
  echo "خطأ: يتطلب السكربت أداة jq. قم بتثبيته: sudo apt-get install jq"
  exit 1
fi

# دمج article.json مع articles.json إذا وجد
if [ "$CONTENT_TYPE" = "article" ] && [ -f "/root/anonymous-islamic/public/data/article.json" ]; then
  if [ -f "$JSON_FILE" ]; then
    echo "دمج article.json مع articles.json..."
    jq -s 'add | unique_by(.id) | sort_by(.date) | reverse' \
      "$JSON_FILE" /root/anonymous-islamic/public/data/article.json > temp.json && \
      mv temp.json "$JSON_FILE"
    rm /root/anonymous-islamic/public/data/article.json
  else
    mv /root/anonymous-islamic/public/data/article.json "$JSON_FILE"
  fi
fi

# إنشاء الدليل إذا لم يكن موجودًا
mkdir -p "$FULL_CONTENT_DIR" "$IMAGES_DIR"

# طلب بيانات المحتوى
echo "أدخل بيانات $CONTENT_TYPE:"
read -p "العنوان: " TITLE
read -p "الملخص (قصير، 1-2 جمل): " SUMMARY
read -p "العنوان الفرعي للمحتوى الطويل: " HEADING
read -p "المحتوى الكامل (سيتم حفظ في ملف منفصل، يمكن أن يكون طويلاً): " CONTENT
read -p "مسار الصورة (مثل /images/${CONTENT_TYPE}s/image.jpg، أو اتركه فارغًا للافتراضي): " IMAGE
read -p "التاريخ (YYYY-MM-DD، مثل 2025-05-29): " DATE

# التحقق من التاريخ
if ! [[ "$DATE" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}$ ]]; then
  echo "خطأ: التاريخ يجب أن يكون بصيغة YYYY-MM-DD (مثل 2025-05-29)"
  exit 1
fi

# التحقق من الصورة
if [ -z "$IMAGE" ] || [ ! -f "/root/anonymous-islamic/public$IMAGE" ]; then
  echo "تحذير: الصورة غير موجودة أو لم يتم تحديدها، سيتم استخدام $DEFAULT_IMAGE"
  IMAGE="$DEFAULT_IMAGE"
  touch "$IMAGES_DIR/placeholder.jpg"
fi

# إنشاء معرف جديد
LAST_ID=$(jq '[.[] | .id] | max' "$JSON_FILE" 2>/dev/null || echo 0)
NEW_ID=$((LAST_ID + 1))

# إنشاء ملف للمحتوى الطويل
FULL_CONTENT_PATH="$FULL_CONTENT_DIR/${NEW_ID}.txt"
echo "$CONTENT" > "$FULL_CONTENT_PATH"
chmod 644 "$FULL_CONTENT_PATH"

# إنشاء عنصر JSON جديد مع رابط للمحتوى الطويل
NEW_ITEM=$(jq -n \
  --arg id "$NEW_ID" \
  --arg title "$TITLE" \
  --arg summary "$SUMMARY" \
  --arg heading "$HEADING" \
  --arg fullContentPath "/data/${CONTENT_TYPE}s/full/${NEW_ID}.txt" \
  --arg image "$IMAGE" \
  --arg date "$DATE" \
  '{id: ($id | tonumber), title: $title, summary: $summary, heading: $heading, fullContentPath: $fullContentPath, image: $image, date: $date}')

# إضافة العنصر إلى ملف JSON
if [ -f "$JSON_FILE" ]; then
  jq ". += [$NEW_ITEM]" "$JSON_FILE" > "$JSON_FILE.tmp" && mv "$JSON_FILE.tmp" "$JSON_FILE"
else
  echo "[$NEW_ITEM]" > "$JSON_FILE"
fi

# التحقق من صلاحية JSON
if ! jq . "$JSON_FILE" >/dev/null 2>&1; then
  echo "خطأ: ملف $JSON_FILE غير صالح بعد الإضافة"
  exit 1
fi

echo "تم إضافة $CONTENT_TYPE بمعرف $NEW_ID إلى $JSON_FILE مع محتوى طويل في $FULL_CONTENT_PATH!"

# اختبار المحتوى
echo "اختبار العرض..."
if ! command -v npx >/dev/null 2>&1; then
  echo "تحذير: npx غير مثبت، قم بتثبيته باستخدام: npm install -g npx"
  echo "افتح $JSON_FILE يدويًا للتحقق"
  exit 0
fi

# تشغيل الخادم المحلي
cd /root/anonymous-islamic/public
npx serve -p 3000 >/dev/null 2>&1 &
SERVER_PID=$!

# الانتظار لحظة لتشغيل الخادم
sleep 2

# فتح الصفحة الرئيسية
PAGE_URL="http://localhost:3000/${CONTENT_TYPE}s.html"
echo "فتح $PAGE_URL للتحقق من القائمة..."
xdg-open "$PAGE_URL" 2>/dev/null || echo "افتح $PAGE_URL يدويًا"

# اختبار صفحة التفاصيل للمقال
if [ "$CONTENT_TYPE" = "article" ]; then
  DETAIL_URL="http://localhost:3000/article.html?id=$NEW_ID"
  echo "فتح $DETAIL_URL للتحقق من 'اقرأ المزيد'..."
  xdg-open "$DETAIL_URL" 2>/dev/null || echo "افتح $DETAIL_URL يدويًا"
fi

# انتظار المستخدم
echo "تحقق من الصفحات في المتصفح، ثم اضغط Ctrl+C لإيقاف الخادم"
wait

# إيقاف الخادم
kill $SERVER_PID 2>/dev/null

# جعل السكربت قابل للتنفيذ
chmod +x "$0"