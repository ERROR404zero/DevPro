document.addEventListener('DOMContentLoaded', async () => {
  const articlesGrid = document.querySelector('.articles-grid');
  const loadingSpinner = document.querySelector('#loadingSpinner');
  const errorMessage = document.querySelector('#errorMessage');
  const searchInput = document.querySelector('#searchInput');

  if (!articlesGrid || !loadingSpinner || !errorMessage || !searchInput) {
    console.error('خطأ: أحد العناصر الأساسية (.articles-grid, #loadingSpinner, #errorMessage, #searchInput) غير موجود.');
    if (errorMessage) {
      errorMessage.textContent = 'خطأ في تحميل الصفحة. يرجى إعادة المحاولة لاحقًا.';
      errorMessage.style.display = 'block';
    }
    return;
  }

  loadingSpinner.style.display = 'block';
  errorMessage.style.display = 'none';

  let articles = [];

  try {
    const response = await fetch('/data/articles.json', { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`خطأ HTTP! الحالة: ${response.status}`);
    }

    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      throw new Error('الاستجابة ليست بصيغة JSON صالحة');
    }

    articles = await response.json();

    if (!Array.isArray(articles)) {
      throw new Error('البيانات المستلمة ليست مصفوفة');
    }

    loadingSpinner.style.display = 'none';

    function displayArticles(articlesToDisplay) {
      articlesGrid.innerHTML = '';
      if (articlesToDisplay.length === 0) {
        const noResults = document.createElement('p');
        noResults.textContent = 'لا توجد مقالات تطابق بحثك.';
        articlesGrid.appendChild(noResults);
        return;
      }

      const fragment = document.createDocumentFragment();
      articlesToDisplay.forEach(article => {
        if (!article.id || !article.title || !article.date) {
          console.warn(`بيانات غير صالحة للمقال ${article.id || 'غير معروف'}`);
          return;
        }

        const articleCard = document.createElement('div');
        articleCard.className = 'article-card';

        const img = document.createElement('img');
        img.src = article.image && article.image.trim() ? article.image : '/images/articles/placeholder.jpg';
        img.alt = article.title ? article.title.replace(/[^\w\s]/gi, '') : 'بدون عنوان';
        img.style.cssText = 'width: 100%; height: auto; border-radius: 8px; margin-bottom: 1rem;';
        img.onerror = () => { img.src = '/images/articles/placeholder.jpg'; };

        const title = document.createElement('h3');
        title.textContent = article.title;

        const summary = document.createElement('p');
        summary.textContent = article.summary || 'لا يوجد ملخص';

        const date = document.createElement('div');
        date.className = 'article-date';
        date.textContent = article.date;

        const link = document.createElement('a');
        link.href = article.id ? `/article.html?id=${encodeURIComponent(article.id)}` : '#';
        link.className = 'read-more';
        link.textContent = 'اقرأ المزيد';
        if (link.href === '#') {
          link.style.pointerEvents = 'none';
          link.style.opacity = '0.5';
        }

        articleCard.append(img, title, summary, date, link);
        fragment.appendChild(articleCard);
      });

      articlesGrid.appendChild(fragment);
    }

    displayArticles(articles);

    let debounceTimeout;
    searchInput.addEventListener('input', () => {
      clearTimeout(debounceTimeout);
      debounceTimeout = setTimeout(() => {
        const searchTerm = searchInput.value.trim().toLowerCase();
        const filteredArticles = articles.filter(article =>
          (article.title || '').toLowerCase().includes(searchTerm) ||
          (article.summary || '').toLowerCase().includes(searchTerm)
        );
        displayArticles(filteredArticles);
      }, 300);
    });

  } catch (error) {
    console.error('خطأ في تحميل المقالات:', error);
    loadingSpinner.style.display = 'none';
    errorMessage.textContent = 'فشل في تحميل المقالات. يرجى إعادة المحاولة لاحقًا.';
    errorMessage.style.display = 'block';
  }
});