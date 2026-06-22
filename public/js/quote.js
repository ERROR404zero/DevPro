document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('reportForm');
    const errorContainer = document.getElementById('errorContainer');
    const submitButton = form?.querySelector('button[type="submit"]');

    if (!form || !errorContainer || !submitButton) {
        console.error('عناصر النموذج مفقودة.');
        return;
    }

    function initEmailJS() {
        if (typeof emailjs === 'undefined') {
            console.error('EmailJS غير محمل.');
            showError('فشل تحميل مكتبة EmailJS.');
            return false;
        }
        try {
            if (!window.EMAILJS_PUBLIC_KEY) {
                console.error('EMAILJS_PUBLIC_KEY غير معرف.');
                showError('خطأ: مفتاح EmailJS غير معرف.');
                return false;
            }
            emailjs.init(window.EMAILJS_PUBLIC_KEY);
            console.log('EmailJS تم تهيئته بنجاح');
            return true;
        } catch (error) {
            console.error('خطأ في تهيئة EmailJS:', error);
            showError('فشل تهيئة EmailJS.');
            return false;
        }
    }

    function showError(message) {
        errorContainer.textContent = sanitizeInput(message);
        errorContainer.style.display = 'block';
        setTimeout(() => {
            errorContainer.style.display = 'none';
        }, 5000);
    }

    function generateCSRFToken() {
        const token = ([1e7] + -1e3 + -4e3 + -8e3 + -1e11).replace(/[018]/g, c =>
            (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16)
        );
        const expiry = Date.now() + 10 * 60 * 1000;
        localStorage.setItem('csrf_token_expiry_report', expiry);
        return token;
    }
    const csrfToken = generateCSRFToken();
    const csrfInput = document.createElement('input');
    csrfInput.type = 'hidden';
    csrfInput.name = 'csrf_token';
    csrfInput.value = csrfToken;
    form.appendChild(csrfInput);

    const DOMPurify = window.DOMPurify || { sanitize: input => input };
    function sanitizeInput(input) {
        return DOMPurify.sanitize(input, {
            ALLOWED_TAGS: [],
            ALLOWED_ATTR: [],
            FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed'],
            FORBID_ATTR: ['onerror', 'onload', 'onclick']
        });
    }

    function loadTurnstileScript() {
        return new Promise((resolve, reject) => {
            if (document.querySelector('script[src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"]')) {
                resolve();
                return;
            }
            const script = document.createElement('script');
            script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
            script.async = true;
            script.defer = true;
            script.onload = () => {
                console.log('سكربت Turnstile تم تحميله بنجاح');
                resolve();
            };
            script.onerror = () => {
                console.error('فشل تحميل سكربت Turnstile');
                reject(new Error('فشل تحميل سكربت Turnstile.'));
            };
            document.head.appendChild(script);
        });
    }

    loadTurnstileScript()
        .then(() => {
            if (!window.turnstile) {
                throw new Error('مكتبة Turnstile غير متوفرة.');
            }
            if (!window.TURNSTILE_SITE_KEY) {
                console.error('TURNSTILE_SITE_KEY غير معرف.');
                showError('خطأ: مفتاح Turnstile غير معرف.');
                return;
            }
            const turnstileContainer = document.querySelector('.cf-turnstile');
            if (turnstileContainer && !turnstileContainer.classList.contains('turnstile-rendered')) {
                window.turnstile.render('.cf-turnstile', {
                    sitekey: window.TURNSTILE_SITE_KEY,
                    theme: 'dark',
                    size: 'compact',
                    callback: (token) => {
                        console.log('Turnstile تم التحقق منه:', token);
                        document.getElementById('turnstileResponse').value = token;
                    },
                    'error-callback': (errorCode) => {
                        console.error('خطأ في Turnstile:', errorCode);
                        showError(`فشل التحقق من Turnstile: ${errorCode}`);
                        setTimeout(() => {
                            window.turnstile.reset('.cf-turnstile');
                            turnstileContainer.classList.remove('turnstile-rendered');
                        }, 2000);
                    },
                    'timeout-callback': () => {
                        console.error('انتهت مهلة Turnstile.');
                        showError('انتهت مهلة التحقق. جاري إعادة المحاولة...');
                    }
                });
                turnstileContainer.classList.add('turnstile-rendered');
            }
        })
        .catch(error => {
            console.error('فشل تحميل Turnstile:', error);
            showError('فشل تحميل مكون التحقق. تحقق من اتصالك بالإنترنت.');
        });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        submitButton.disabled = true;
        submitButton.textContent = 'جاري الإرسال...';
        errorContainer.style.display = 'none';

        const lastSubmission = localStorage.getItem('last_submission_report');
        if (lastSubmission && Date.now() - parseInt(lastSubmission) < 60 * 1000) {
            showError('يرجى الانتظار دقيقة واحدة بين كل محاولة إرسال.');
            submitButton.disabled = false;
            submitButton.textContent = 'إرسال طلب السعر';
            return;
        }

        const csrfExpiry = localStorage.getItem('csrf_token_expiry_report');
        if (!csrfExpiry || Date.now() > parseInt(csrfExpiry)) {
            showError('رمز CSRF منتهي الصلاحية. يرجى تحديث الصفحة.');
            submitButton.disabled = false;
            submitButton.textContent = 'إرسال طلب السعر';
            return;
        }

        if (!initEmailJS()) {
            submitButton.disabled = false;
            submitButton.textContent = 'إرسال طلب السعر';
            return;
        }

        try {
            const name = sanitizeInput(form.querySelector('#name')?.value.trim() || '');
            const email = sanitizeInput(form.querySelector('#email')?.value.trim() || '');
            const phone = sanitizeInput(form.querySelector('#phone')?.value.trim() || '');
            const projectType = sanitizeInput(form.querySelector('#projectType')?.value || 'غير محدد');
            const budget = sanitizeInput(form.querySelector('#budget')?.value || 'غير محدد');
            const details = sanitizeInput(form.querySelector('#details')?.value.trim() || '');
            const submittedCSRF = sanitizeInput(form.querySelector('[name="csrf_token"]').value);
            const turnstileToken = document.getElementById('turnstileResponse')?.value;

            if (!name || !email || !details || !turnstileToken) {
                showError('يرجى ملء جميع الحقول المطلوبة والتحقق من Turnstile.');
                throw new Error('الحقول المطلوبة مفقودة');
            }
            if (details.length < 10) {
                showError('يرجى كتابة 10 أحرف على الأقل في تفاصيل المشروع.');
                throw new Error('تفاصيل المشروع قصيرة جداً');
            }
            if (details.length > 3000) {
                showError('تفاصيل المشروع طويلة جداً. الحد الأقصى 3000 حرف.');
                throw new Error('تفاصيل المشروع طويلة جداً');
            }
            if (submittedCSRF !== csrfToken) {
                showError('خطأ في التحقق من CSRF. يرجى المحاولة مجدداً.');
                throw new Error('فشل التحقق من CSRF');
            }

            const response = await fetch('/.netlify/functions/send-email', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    name,
                    email,
                    phone,
                    project_type: projectType,
                    budget,
                    project_details: details,
                    turnstile_token: turnstileToken,
                    csrf_token: submittedCSRF
                })
            });

            const responseData = await response.json();
            console.log('استجابة الخادم:', response.status, responseData);

            if (!response.ok) {
                let errorMessage = responseData.error || 'فشل إرسال طلب السعر: خطأ غير معروف';
                if (responseData.errorCodes) {
                    errorMessage += ` (أكواد الخطأ: ${responseData.errorCodes.join(', ')})`;
                }
                throw new Error(errorMessage);
            }

            alert('تم إرسال طلب عرض السعر بنجاح! سنتواصل معك قريباً.');
            form.reset();
            window.turnstile.reset('.cf-turnstile');
            localStorage.setItem('last_submission_report', Date.now());
        } catch (error) {
            console.error('خطأ في إرسال طلب السعر:', error.message, error.stack);
            showError(`حدث خطأ: ${error.message}`);
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = 'إرسال طلب السعر';
        }
    });
});