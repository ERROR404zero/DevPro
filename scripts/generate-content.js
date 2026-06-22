const fs = require('fs').promises;
const path = require('path');

async function generateContent() {
  try {
    // قراءة بيانات المقالات
    const articles = await fs.readFile(path.join(__dirname, '../public/data/articles.json'), 'utf8');
    console.log('تم تحميل المقالات:', articles);

    // قراءة بيانات الأخبار
    const news = await fs.readFile(path.join(__dirname, '../public/data/news.json'), 'utf8');
    console.log('تم تحميل الأخبار:', news);

    // يمكن إضافة المزيد من المعالجة هنا (مثل تحديث HTML)
  } catch (error) {
    console.error('خطأ في تحميل المحتوى:', error);
  }
}

generateContent();
