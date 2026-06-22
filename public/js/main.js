document.addEventListener('DOMContentLoaded', () => {
    loadTechNews();
    initEvents();
    initContactForm();
});

function loadTechNews() {
    const news = [
        { text: "DevPro تطلق منصة جديدة لتطوير التطبيقات باستخدام Flutter", image: "/images/news/flutter.jpg" },
        { text: "أحدث تقنيات الأمن السيبراني: دليل شامل لحماية أنظمتك", image: "/images/news/cybersecurity.jpg" },
        { text: "DevPro تفوز بجائزة أفضل شركة تقنية ناشئة لعام 2026", image: "/images/news/award.jpg" },
        { text: "دليل شامل لاختيار أفضل إطار عمل لتطوير الويب", image: "/images/news/webdev.jpg" },
        { text: "DevPro تطلق خدمة استشارات الذكاء الاصطناعي للشركات", image: "/images/news/ai.jpg" },
        { text: "أفضل ممارسات تطوير تطبيقات الهواتف الذكية في 2026", image: "/images/news/mobile.jpg" },
        { text: "DevPro تنظم مؤتمراً تقنياً حول مستقبل البرمجيات", image: "/images/news/conference.jpg" },
        { text: "نصائح لتحسين أداء مواقع الويب وتجربة المستخدم", image: "/images/news/performance.jpg" },
    ];

    const ticker = document.querySelector('.news-ticker');
    if (!ticker) return;

    ticker.innerHTML = '';

    const track = document.createElement('div');
    track.className = 'news-ticker-track';

    news.forEach(item => {
        const div = document.createElement('div');
        div.className = 'news-item';
        div.innerHTML = `
            <img src="${item.image}" alt="خبر تقني">
            <span>${item.text}</span>
        `;
        track.appendChild(div);
    });

    ticker.appendChild(track);

    setTimeout(() => {
        const trackWidth = track.scrollWidth;
        const tickerWidth = ticker.offsetWidth;
        const distance = trackWidth + tickerWidth;
        const speed = 50;
        const duration = distance / speed;
        track.style.animationDuration = `${duration}s`;
    }, 100);
}

function initEvents() {
    const buttons = [
        { selector: '.register-btn', url: '/contact.html' },
        { selector: '.primary-btn', url: '/services.html' },
        { selector: '.secondary-btn', url: '/quote.html' }
    ];

    buttons.forEach(({ selector, url }) => {
        const btn = document.querySelector(selector);
        if (btn) {
            btn.addEventListener('click', (e) => {
                e.preventDefault();
                btn.style.transform = 'scale(0.95)';
                setTimeout(() => {
                    window.location.href = url;
                }, 150);
            });

            btn.addEventListener('transitionend', () => {
                btn.style.transform = 'scale(1)';
            });
        }
    });
}

function initContactForm() {
    const contactForm = document.querySelector('#contactForm');
    if (!contactForm) {
        return;
    }

    contactForm.addEventListener('submit', async (e) => {
        e.preventDefault();

        const name = contactForm.querySelector('#name').value.trim();
        const email = contactForm.querySelector('#email').value.trim();
        const service = contactForm.querySelector('#service')?.value || 'غير محدد';
        const message = contactForm.querySelector('#message').value.trim();

        if (!name || !email || !message) {
            alert('يرجى ملء جميع الحقول المطلوبة.');
            return;
        }

        if (message.length < 10) {
            alert('يرجى كتابة 10 أحرف على الأقل في الرسالة.');
            return;
        }

        const formData = {
            name,
            email,
            service: service || 'غير محدد',
            message
        };

        const submitBtn = contactForm.querySelector('button[type="submit"]');
        submitBtn.disabled = true;
        submitBtn.textContent = 'جارٍ الإرسال...';

        try {
            if (typeof emailjs !== 'undefined' && window.EMAILJS_PUBLIC_KEY) {
                emailjs.init(window.EMAILJS_PUBLIC_KEY);
                await emailjs.send(
                    window.EMAILJS_SERVICE_ID || 'YOUR_SERVICE_ID',
                    window.EMAILJS_TEMPLATE_CONTACT || 'YOUR_TEMPLATE_ID',
                    formData
                );
            } else {
                console.log('تم إرسال النموذج:', formData);
                await new Promise(resolve => setTimeout(resolve, 1000));
            }

            alert('تم إرسال رسالتك بنجاح! سنتواصل معك قريباً.');
            contactForm.reset();
        } catch (error) {
            console.error('خطأ في إرسال البريد:', error);
            alert('حدث خطأ أثناء الإرسال. يرجى المحاولة لاحقاً.');
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = 'إرسال الرسالة';
        }
    });
}

window.addEventListener('error', (event) => {
    console.error('حدث خطأ في JavaScript:', event.message, event.filename, event.lineno);
});

let resizeTimeout;
window.addEventListener('resize', () => {
    clearTimeout(resizeTimeout);
    resizeTimeout = setTimeout(() => {
        loadTechNews();
    }, 200);
});