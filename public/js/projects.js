document.addEventListener('DOMContentLoaded', async () => {
  const articlesGrid = document.querySelector('.articles-grid');
  const loadingSpinner = document.querySelector('#loadingSpinner');
  const errorMessage = document.querySelector('#errorMessage');
  const searchInput = document.querySelector('#searchInput');

  if (!articlesGrid || !loadingSpinner || !errorMessage || !searchInput) {
    console.error('خطأ: أحد العناصر الأساسية (.articles-grid, #loadingSpinner, #errorMessage, #searchInput) غير موجود.');
    if (errorMessage) {
      errorMessage.textContent = 'خطأ في تحميل الصفحة. يرجى إعادة المحاولة لاحقاً.';
      errorMessage.style.display = 'block';
    }
    return;
  }

  loadingSpinner.style.display = 'block';
  errorMessage.style.display = 'none';

  let projects = [];

  try {
    const response = await fetch('/data/projects.json', { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`خطأ HTTP! الحالة: ${response.status}`);
    }

    const contentType = response.headers.get('content-type');
    if (!contentType || !contentType.includes('application/json')) {
      throw new Error('الاستجابة ليست بصيغة JSON صالحة');
    }

    projects = await response.json();

    if (!Array.isArray(projects)) {
      throw new Error('البيانات المستلمة ليست مصفوفة');
    }

    loadingSpinner.style.display = 'none';

    function displayProjects(projectsToDisplay) {
      articlesGrid.innerHTML = '';
      if (projectsToDisplay.length === 0) {
        const noResults = document.createElement('p');
        noResults.textContent = 'لا توجد مشاريع تطابق بحثك.';
        articlesGrid.appendChild(noResults);
        return;
      }

      const fragment = document.createDocumentFragment();
      projectsToDisplay.forEach(project => {
        if (!project.id || !project.title) {
          console.warn(`بيانات غير صالحة للمشروع ${project.id || 'غير معروف'}`);
          return;
        }

        const projectCard = document.createElement('div');
        projectCard.className = 'article-card';

        const img = document.createElement('img');
        img.src = project.image && project.image.trim() ? project.image : '/images/projects/placeholder.jpg';
        img.alt = project.title ? project.title.replace(/[^\w\s]/gi, '') : 'بدون عنوان';
        img.style.cssText = 'width: 100%; height: auto; border-radius: 8px; margin-bottom: 1rem;';
        img.onerror = () => { img.src = '/images/projects/placeholder.jpg'; };

        const title = document.createElement('h3');
        title.textContent = project.title;

        const summary = document.createElement('p');
        summary.textContent = project.summary || 'لا يوجد ملخص';

        const date = document.createElement('div');
        date.className = 'article-date';
        date.textContent = project.date || 'غير محدد';

        const link = document.createElement('a');
        link.href = project.id ? `/project-detail.html?id=${encodeURIComponent(project.id)}` : '#';
        link.className = 'read-more';
        link.textContent = 'عرض التفاصيل';
        if (link.href === '#') {
          link.style.pointerEvents = 'none';
          link.style.opacity = '0.5';
        }

        projectCard.append(img, title, summary, date, link);
        fragment.appendChild(projectCard);
      });

      articlesGrid.appendChild(fragment);
    }

    displayProjects(projects);

    let debounceTimeout;
    searchInput.addEventListener('input', () => {
      clearTimeout(debounceTimeout);
      debounceTimeout = setTimeout(() => {
        const searchTerm = searchInput.value.trim().toLowerCase();
        const filteredProjects = projects.filter(project =>
          (project.title || '').toLowerCase().includes(searchTerm) ||
          (project.summary || '').toLowerCase().includes(searchTerm)
        );
        displayProjects(filteredProjects);
      }, 300);
    });

  } catch (error) {
    console.error('خطأ في تحميل المشاريع:', error);
    loadingSpinner.style.display = 'none';
    errorMessage.textContent = 'فشل في تحميل المشاريع. يرجى إعادة المحاولة لاحقاً.';
    errorMessage.style.display = 'block';
  }
});