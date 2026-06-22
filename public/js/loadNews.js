document.addEventListener('DOMContentLoaded', async () => {
  const loadingSpinner = document.getElementById('loadingSpinner');
  const errorMessage = document.getElementById('errorMessage');
  const newsContent = document.getElementById('news-content');
  const titleElement = document.getElementById('news-title');
  const summaryElement = document.getElementById('news-summary');
  const headingElement = document.getElementById('news-heading');
  const contentElement = document.getElementById('news-text');
  const imageElement = document.getElementById('news-image');
  const dateElement = document.getElementById('news-date');

  loadingSpinner.style.display = 'block';
  errorMessage.style.display = 'none';
  newsContent.style.display = 'none';

  try {
    const urlParams = new URLSearchParams(window.location.search);
    const newsId = urlParams.get('id');
    if (!newsId) {
      throw new Error('معرف الخبر غير موجود.');
    }

    const response = await fetch('/data/news.json', { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }

    const newsItems = await response.json();
    const newsItem = newsItems.find(n => n.id === Number(newsId));

    if (newsItem) {
      loadingSpinner.style.display = 'none';
      newsContent.style.display = 'block';

      titleElement.textContent = newsItem.title || 'بدون عنوان';
      summaryElement.textContent = newsItem.summary || 'بدون ملخص';
      headingElement.textContent = newsItem.heading || '';
      imageElement.src = newsItem.image && newsItem.image !== 'ليس الان' ? newsItem.image : '/images/placeholder.jpg';
      imageElement.alt = newsItem.title || 'صورة الخبر';
      dateElement.textContent = newsItem.date || 'بدون تاريخ';
      contentElement.textContent = ''; 
      if (newsItem.fullContentPath) {
        try {
          const fullResponse = await fetch(newsItem.fullContentPath, { cache: 'no-store' });
          if (!fullResponse.ok) {
            throw new Error(`فشل تحميل المحتوى الطويل: ${fullResponse.status}`);
          }
          const fullContent = await fullResponse.text();
          contentElement.innerHTML = fullContent.replace(/\n/g, '<br>');
        } catch (error) {
          console.error('خطأ في تحميل المحتوى الطويل:', error);
          contentElement.textContent = 'فشل تحميل المحتوى الطويل. يرجى المحاولة لاحقاً.';
        }
      } else {
        contentElement.textContent = 'لا يوجد محتوى طويل متاح لهذا الخبر.';
      }
    } else {
      throw new Error('الخبر غير موجود.');
    }
  } catch (error) {
    console.error('خطأ في تحميل الخبر:', error);
    loadingSpinner.style.display = 'none';
    errorMessage.style.display = 'block';
    errorMessage.textContent = `حدث خطأ أثناء تحميل الخبر: ${error.message}`;
  }
});