document.addEventListener('DOMContentLoaded', async () => {
    const elements = {
        storyContent: document.querySelector('#story-content'),
        loadingSpinner: document.querySelector('#loadingSpinner'),
        errorMessage: document.querySelector('#errorMessage'),
        storyTitle: document.querySelector('#story-title'),
        storySummary: document.querySelector('#story-summary'),
        storyImage: document.querySelector('#story-image'),
        storyDate: document.querySelector('#story-date'),
        storyHeading: document.querySelector('#story-heading'),
        storyText: document.querySelector('#story-text')
    };

    for (const [key, element] of Object.entries(elements)) {
        if (!element) {
            console.error(`عنصر #${key} غير موجود.`);
            return;
        }
    }

    const {
        storyContent,
        loadingSpinner,
        errorMessage,
        storyTitle,
        storySummary,
        storyImage,
        storyDate,
        storyHeading,
        storyText
    } = elements;

    loadingSpinner.style.display = 'block';
    errorMessage.style.display = 'none';
    storyContent.style.display = 'none';

    try {
        const urlParams = new URLSearchParams(window.location.search);
        const storyId = urlParams.get('id');

        if (!storyId) {
            throw new Error('معرف المشروع مفقود في عنوان URL.');
        }

        const response = await fetch('/data/projects.json', { cache: 'no-store' });
        if (!response.ok) {
            throw new Error(`HTTP error! Status: ${response.status}`);
        }

        const projects = await response.json();
        const project = projects.find(p => p.id === parseInt(storyId));

        if (!project) {
            throw new Error('المشروع غير موجود.');
        }

        storyTitle.textContent = project.title || 'بدون عنوان';
        storySummary.textContent = project.summary || 'لا يوجد ملخص';
        storyImage.src = project.image && project.image.trim() !== '' ? project.image : '/images/projects/placeholder.jpg';
        storyImage.alt = project.title || 'صورة المشروع';
        storyImage.onerror = () => {
            storyImage.src = '/images/projects/placeholder.jpg';
            storyImage.alt = 'صورة بديلة للمشروع';
        };
        storyDate.textContent = project.date || 'غير محدد';
        storyHeading.textContent = project.heading || '';

        if (project.fullContentPath) {
            const contentResponse = await fetch(project.fullContentPath, { cache: 'no-store' });
            if (!contentResponse.ok) {
                throw new Error(`HTTP error! Status: ${contentResponse.status}`);
            }

            const content = await contentResponse.text();
            const parser = new DOMParser();
            const doc = parser.parseFromString(content, 'text/html');
            const contentElement = doc.querySelector('body') || doc;

            if (contentElement.innerHTML.trim()) {
                storyText.innerHTML = contentElement.innerHTML;
            } else {
                storyText.textContent = 'المحتوى الكامل غير متوفر أو فارغ.';
            }
        } else {
            storyText.textContent = 'المحتوى الكامل غير متوفر لهذا المشروع.';
        }

        loadingSpinner.style.display = 'none';
        storyContent.style.display = 'block';
    } catch (error) {
        console.error('خطأ في تحميل المشروع:', error);
        loadingSpinner.style.display = 'none';
        errorMessage.style.display = 'block';
        errorMessage.textContent = `حدث خطأ أثناء تحميل المشروع: ${error.message}`;
    }
});