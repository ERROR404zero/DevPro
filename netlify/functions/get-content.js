const fs = require('fs').promises;
const path = require('path');

exports.handler = async (event, context) => {
  // التحقق من طريقة الطلب
  if (event.httpMethod !== 'GET') {
    return {
      statusCode: 405,
      body: JSON.stringify({ error: 'طريقة الطلب غير مدعومة. استخدم GET.' })
    };
  }

  // إضافة رؤوس الأمان والتخزين المؤقت
  const headers = {
    'Content-Type': 'application/json',
    'Cache-Control': 'public, max-age=3600', // التخزين المؤقت لمدة ساعة
    'Access-Control-Allow-Origin': process.env.URL || 'https://anonymous-islamic.netlify.app', // تحديد النطاق المسموح
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN'
  };

  try {
    // تحميل ملفات JSON
    const dataDir = path.join(__dirname, '../../public/data');
    const [amjadna, articles, news] = await Promise.all([
      fs.readFile(path.join(dataDir, 'amjadna.json'), 'utf8').catch(() => '{}'),
      fs.readFile(path.join(dataDir, 'articles.json'), 'utf8').catch(() => '{}'),
      fs.readFile(path.join(dataDir, 'news.json'), 'utf8').catch(() => '{}')
    ]);

    // تحليل البيانات
    const parsedData = {
      amjadna: JSON.parse(amjadna || '{}'),
      articles: JSON.parse(articles || '{}'),
      news: JSON.parse(news || '{}')
    };

    // التحقق من صحة البيانات
    if (!Array.isArray(parsedData.articles)) {
      console.error('خطأ: ملف articles.json لا يحتوي على مصفوفة.');
      parsedData.articles = [];
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify(parsedData)
    };
  } catch (error) {
    console.error('خطأ في تحميل البيانات:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'فشل تحميل البيانات. حاول لاحقًا.' })
    };
  }
};