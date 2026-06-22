document.addEventListener('DOMContentLoaded', function() {
  const form = document.getElementById('join-form');
  if (!form) {
    console.error('عنصر join-form غير موجود.');
    return;
  }

  const submitBtn = form.querySelector('input[type="submit"], button[type="submit"]');
  const errorContainer = document.createElement('div');
  errorContainer.className = 'error-message';
  errorContainer.style.color = 'var(--danger-color)';
  errorContainer.style.display = 'none';
  errorContainer.style.marginBottom = '1rem';
  errorContainer.style.textAlign = 'center';
  form.insertBefore(errorContainer, form.firstChild);

  function initEmailJS() {
    if (typeof emailjs === 'undefined') {
      console.error('EmailJS غير محمل.');
      showError('فشل تحميل مكتبة EmailJS. يرجى التحقق من الاتصال بالإنترنت.');
      return false;
    }
    try {
      emailjs.init(window.EMAILJS_PUBLIC_KEY || '');
      console.log('EmailJS تم تهيئته بنجاح');
      return true;
    } catch (error) {
      console.error('خطأ في تهيئة EmailJS:', error);
      showError('فشل تهيئة EmailJS. يرجى التحقق من إعدادات المفتاح.');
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
    localStorage.setItem('csrf_token_expiry_join', expiry);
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
      ALLOWED_ATTR: {},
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
      const turnstileScript = document.createElement('script');
      turnstileScript.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      turnstileScript.async = true;
      turnstileScript.defer = true;
      turnstileScript.onload = resolve;
      turnstileScript.onerror = () => reject(new Error('فشل تحميل سكربت Turnstile.'));
      document.head.appendChild(turnstileScript);
    });
  }

  loadTurnstileScript()
    .then(() => {
      if (!window.turnstile) {
        throw new Error('مكتبة Turnstile غير متوفرة.');
      }
      if (!window.TURNSTILE_SITE_KEY) {
        console.error('TURNSTILE_SITE_KEY غير معرف.');
        showError('خطأ في الإعداد: مفتاح Turnstile غير معرف.');
        return;
      }
      const turnstileContainer = document.querySelector('.cf-turnstile');
      if (turnstileContainer && !turnstileContainer.classList.contains('turnstile-rendered')) {
        window.turnstile.render('.cf-turnstile', {
          sitekey: window.TURNSTILE_SITE_KEY,
          theme: 'dark',
          size: 'compact',
          callback: () => console.log('Turnstile تم عرضه وتم التحقق منه'),
          'error-callback': (errorCode) => {
            console.error('خطأ في عرض Turnstile:', errorCode);
            showError('فشل التحقق من Turnstile. جاري إعادة المحاولة...');
            setTimeout(() => {
              window.turnstile.reset('.cf-turnstile');
              turnstileContainer.classList.remove('turnstile-rendered');
            }, 2000);
          }
        });
        turnstileContainer.classList.add('turnstile-rendered');
      }
    })
    .catch(error => {
      console.error('فشل تحميل Turnstile:', error);
      showError('فشل تحميل مكون التحقق. يرجى التحقق من اتصالك بالإنترنت.');
    });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    submitBtn.disabled = true;
    submitBtn.textContent = 'جارٍ الإرسال...';
    errorContainer.style.display = 'none';

    const lastSubmission = localStorage.getItem('last_submission_join');
    if (lastSubmission && Date.now() - parseInt(lastSubmission) < 60 * 1000) {
      showError('يرجى الانتظار دقيقة واحدة بين كل محاولة إرسال.');
      submitBtn.disabled = false;
      submitBtn.textContent = 'إرسال';
      return;
    }

    const csrfExpiry = localStorage.getItem('csrf_token_expiry_join');
    if (!csrfExpiry || Date.now() > parseInt(csrfExpiry)) {
      showError('رمز CSRF منتهي الصلاحية. يرجى تحديث الصفحة.');
      submitBtn.disabled = false;
      submitBtn.textContent = 'إرسال';
      return;
    }

    if (!initEmailJS()) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'إرسال';
      return;
    }

    try {
      const name = sanitizeInput(form.querySelector('#name')?.value.trim() || '');
      const email = sanitizeInput(form.querySelector('#email')?.value.trim() || '');
      const message = sanitizeInput(form.querySelector('#message')?.value.trim() || '');
      const service = sanitizeInput(form.querySelector('#service')?.value || 'غير محدد');
      const submittedCSRF = sanitizeInput(form.querySelector('[name="csrf_token"]').value);
      const turnstileToken = form.querySelector('input[name="cf-turnstile-response"]')?.value;

      if (!name || !email || !message || !turnstileToken) {
        showError('يرجى ملء جميع الحقول المطلوبة والتحقق من Turnstile.');
        throw new Error('الحقول المطلوبة مفقودة');
      }
      if (message.length < 10) {
        showError('يرجى كتابة 10 أحرف على الأقل في الرسالة.');
        throw new Error('الرسالة قصيرة جداً');
      }
      if (message.length > 2000) {
        showError('الرسالة طويلة جداً. الحد الأقصى 2000 حرف.');
        throw new Error('الرسالة طويلة جداً');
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
          service,
          message,
          turnstile_token: turnstileToken,
          csrf_token: submittedCSRF
        })
      });

      const responseText = await response.text();
      console.log('Response Text:', responseText);

      if (!response.ok) {
        const errorData = responseText ? JSON.parse(responseText) : { error: 'استجابة غير صالحة' };
        throw new Error(errorData.error || 'فشل الإرسال');
      }

      alert('تم إرسال طلبك بنجاح! سنتواصل معك قريباً.');
      form.reset();
      window.turnstile.reset('.cf-turnstile');
      localStorage.setItem('last_submission_join', Date.now());
    } catch (error) {
      console.error('خطأ في إرسال الطلب:', error.message);
      showError(`حدث خطأ أثناء الإرسال: ${error.message}`);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'إرسال';
    }
  });
});