document.addEventListener('DOMContentLoaded', async () => {

  const newsGrid = document.querySelector('.news-grid');
  const loadingSpinner = document.querySelector('#loadingSpinner');
  const errorMessage = document.querySelector('#errorMessage');


  if (!newsGrid || !loadingSpinner || !errorMessage) {
    console.error('خطأ: أحد العناصر الأساسية (.news-grid, #loadingSpinner, #errorMessage) غير موجود.');
    if (errorMessage) {
      errorMessage.textContent = 'خطأ في تحميل الصفحة. يرجى إعادة المحاولة لاحقاً.';
      errorMessage.style.display = 'block';
    }
    return;
  }


  loadingSpinner.style.display = 'block';
  errorMessage.style.display = 'none';

  try {

    const response = await fetch('/data/services.json', { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`خطأ HTTP! الحالة: ${response.status}`);
    }

    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      throw new Error('الاستجابة ليست بصيغة JSON صالحة');
    }

    const services = await response.json();


    if (!Array.isArray(services)) {
      throw new Error('البيانات المستلمة ليست مصفوفة');
    }


    loadingSpinner.style.display = 'none';


    const fragment = document.createDocumentFragment();
    services.forEach(item => {

      if (!item.id || !item.title || !item.date) {
        console.warn(`بيانات غير صالحة للخدمة ${item.id || 'غير معروف'}`);
        return;
      }


      const serviceCard = document.createElement('div');
      serviceCard.className = 'news-card';


      const img = document.createElement('img');
      img.src = item.image && item.image.trim() ? item.image : '/images/services/placeholder.jpg';
      img.alt = item.title ? item.title.replace(/[^\w\s]/gi, '') : 'بدون عنوان';
      img.style.cssText = 'width: 100%; height: auto; border-radius: 8px; margin-bottom: 1rem;';
      img.onerror = () => { img.src = '/images/services/placeholder.jpg'; };


      const title = document.createElement('h3');
      title.textContent = item.title; 


      const summary = document.createElement('p');
      summary.textContent = item.summary || 'لا يوجد ملخص'; 


      const date = document.createElement('div');
      date.className = 'news-date';
      date.textContent = item.date; 

      const link = document.createElement('a');
      link.href = item.fullContentPath && item.fullContentPath.trim() 
        ? `/service-detail.html?id=${encodeURIComponent(item.id)}` 
        : '#';
      link.className = 'read-more';
      link.textContent = 'عرض التفاصيل';
      if (link.href === '#') {
        link.style.pointerEvents = 'none'; 
        link.style.opacity = '0.5';
      }

     
      serviceCard.append(img, title, summary, date, link);
      fragment.appendChild(serviceCard);
    });


    newsGrid.innerHTML = '';
    newsGrid.appendChild(fragment);

  } catch (error) {

    console.error('خطأ في تحميل الخدمات:', error);
    loadingSpinner.style.display = 'none';
    errorMessage.textContent = 'فشل في تحميل الخدمات. يرجى إعادة المحاولة لاحقاً.';
    errorMessage.style.display = 'block';
  }
});