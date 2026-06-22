document.addEventListener('DOMContentLoaded', async () => {
  const loadingSpinner = document.getElementById('loadingSpinner');
  const errorMessage = document.getElementById('errorMessage');
  const articleContent = document.getElementById('article-content');
  const titleElement = document.getElementById('article-title');
  const summaryElement = document.getElementById('article-summary');
  const headingElement = document.getElementById('article-heading');
  const contentElement = document.getElementById('article-text');
  const imageElement = document.getElementById('article-image');
  const dateElement = document.getElementById('article-date');

  loadingSpinner.style.display = 'block';
  errorMessage.style.display = 'none';
  articleContent.style.display = 'none';

  try {
    const urlParams = new URLSearchParams(window.location.search);
    const articleId = urlParams.get('id');
    if (!articleId) {
      throw new Error('معرف المقال غير موجود.');
    }

    const response = await fetch('/data/articles.json', { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }

    const articles = await response.json();
    const article = articles.find(a => a.id === Number(articleId));

    if (article) {
      loadingSpinner.style.display = 'none';
      articleContent.style.display = 'block';

      titleElement.textContent = article.title || 'بدون عنوان';
      summaryElement.textContent = article.summary || 'بدون ملخص';
      headingElement.textContent = article.heading || '';
      imageElement.src = article.image && article.image !== 'ليس الان' ? article.image : '/images/placeholder.jpg';
      imageElement.alt = article.title || 'صورة المقال';
      dateElement.textContent = article.date || 'بدون تاريخ';

      if (article.fullContentPath) {
        try {
          const fullResponse = await fetch(article.fullContentPath, { cache: 'no-store' });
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
        contentElement.textContent = 'لا يوجد محتوى طويل متاح لهذا المقال.';
      }
    } else {
      throw new Error('المقال غير موجود.');
    }
  } catch (error) {
    console.error('خطأ في تحميل المقال:', error);
    loadingSpinner.style.display = 'none';
    errorMessage.style.display = 'block';
    errorMessage.textContent = `حدث خطأ أثناء تحميل المقال: ${error.message}`;
  }
});