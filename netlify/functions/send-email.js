require('dotenv').config();
const emailjs = require('@emailjs/nodejs');
const fetch = require('node-fetch');

// تخزين مؤقت لتتبع الطلبات
const submissionCounts = new Map();

exports.handler = async (event) => {
    try {
        // التحقق من وجود البيانات
        if (!event.body || typeof event.body !== 'string') {
            console.error('طلب بدون بيانات صالحة:', event);
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'تم إرسال طلب بدون بيانات صالحة.' }),
            };
        }

        // التحقق من متغيرات البيئة
        const requiredEnvVars = [
            'TURNSTILE_SECRET_KEY',
            'EMAILJS_SERVICE_ID',
            'EMAILJS_PUBLIC_KEY',
            'EMAILJS_PRIVATE_KEY',
            'EMAILJS_TEMPLATE_REPORT',
            'EMAILJS_TEMPLATE_CONTACT'
        ];
        for (const envVar of requiredEnvVars) {
            if (!process.env[envVar]) {
                console.error(`متغير البيئة ${envVar} مفقود.`);
                return {
                    statusCode: 500,
                    body: JSON.stringify({ error: `خطأ في الإعداد: ${envVar} غير معرف.` }),
                };
            }
        }

        // الحصول على عنوان IP
        const clientIp = event.headers['client-ip'] || event.headers['x-forwarded-for'] || 'unknown';
        const now = Date.now();
        const submission = submissionCounts.get(clientIp) || { count: 0, lastReset: now };

        // إعادة تعيين العداد كل ساعة
        if (now - submission.lastReset > 60 * 60 * 1000) {
            submission.count = 0;
            submission.lastReset = now;
        }

        // الحد الأقصى: 5 طلبات لكل IP في الساعة
        if (submission.count >= 5) {
            console.warn(`تجاوز الحد الأقصى للطلبات لـ IP: ${clientIp}`);
            return {
                statusCode: 429,
                body: JSON.stringify({ error: 'تم تجاوز الحد الأقصى للطلبات. حاول مجددًا لاحقًا.' }),
            };
        }

        submission.count += 1;
        submissionCounts.set(clientIp, submission);

        const data = JSON.parse(event.body);
        const { report_title, report_details, reason, expertise, hacking_fields, turnstile_token, csrf_token } = data;

        // التحقق من CSRF
        if (!csrf_token || typeof csrf_token !== 'string' || csrf_token.length < 10) {
            console.error('رمز CSRF غير صالح:', csrf_token);
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'رمز CSRF غير صالح.' }),
            };
        }

        // التحقق من الحقول المطلوبة
        const isReport = report_title && report_details;
        const isJoin = reason && expertise;

        if (!isReport && !isJoin) {
            console.error('بيانات النموذج مفقودة:', data);
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'البيانات المطلوبة لنموذج البلاغ أو الانضمام مفقودة.' }),
            };
        }

        if (!turnstile_token) {
            console.error('رمز Turnstile مفقود:', data);
            return {
                statusCode: 400,
                body: JSON.stringify({ error: 'رمز Turnstile مطلوب.' }),
            };
        }

        if (isReport) {
            if (!report_title || report_title.length > 100) {
                console.error('عنوان البلاغ غير صالح:', report_title);
                return {
                    statusCode: 400,
                    body: JSON.stringify({ error: 'عنوان البلاغ مفقود أو طويل جدًا (الحد الأقصى 100 حرف).' }),
                };
            }
            if (!report_details || report_details.length < 10 || report_details.length > 2000) {
                console.error('تفاصيل البلاغ غير صالحة:', report_details);
                return {
                    statusCode: 400,
                    body: JSON.stringify({ error: 'تفاصيل البلاغ يجب أن تكون بين 10 و2000 حرف.' }),
                };
            }
        }

        if (isJoin) {
            if (!reason || reason.length < 10 || reason.length > 1000) {
                console.error('أسباب الانضمام غير صالحة:', reason);
                return {
                    statusCode: 400,
                    body: JSON.stringify({ error: 'الأسباب يجب أن تكون بين 10 و1000 حرف.' }),
                };
            }
            if (!expertise || expertise.length < 10 || expertise.length > 1000) {
                console.error('الخبرة غير صالحة:', expertise);
                return {
                    statusCode: 400,
                    body: JSON.stringify({ error: 'الخبرة يجب أن تكون بين 10 و1000 حرف.' }),
                };
            }
            if (hacking_fields && hacking_fields.length > 1000) {
                console.error('مجالات الاختراق طويلة جدًا:', hacking_fields);
                return {
                    statusCode: 400,
                    body: JSON.stringify({ error: 'مجالات الاختراق طويلة جدًا.' }),
                };
            }
        }

        // التحقق من Turnstile مع مهلة زمنية
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 5000); // مهلة 5 ثوانٍ
        let verifyResponse;
        try {
            verifyResponse = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    secret: process.env.TURNSTILE_SECRET_KEY,
                    response: turnstile_token
                }),
                signal: controller.signal
            });
        } catch (error) {
            console.error('فشل طلب التحقق من Turnstile:', error.message);
            return {
                statusCode: 500,
                body: JSON.stringify({ error: 'فشل الاتصال بخدمة Turnstile.' }),
            };
        } finally {
            clearTimeout(timeoutId);
        }

        const verifyResult = await verifyResponse.json();
        console.log('استجابة Turnstile API:', verifyResult);

        if (!verifyResult.success) {
            console.error('أخطاء Turnstile:', verifyResult['error-codes']);
            return {
                statusCode: 400,
                body: JSON.stringify({
                    error: 'فشل التحقق من Turnstile.',
                    errorCodes: verifyResult['error-codes'] || ['غير محدد']
                })
            };
        }

        // التحقق من صلاحية رمز Turnstile
        if (verifyResult['challenge_ts']) {
            const tokenTime = new Date(verifyResult['challenge_ts']).getTime();
            if (Date.now() - tokenTime > 5 * 60 * 1000) {
                console.error('رمز Turnstile منتهي الصلاحية:', verifyResult['challenge_ts']);
                return {
                    statusCode: 400,
                    body: JSON.stringify({ error: 'رمز Turnstile منتهي الصلاحية.' }),
                };
            }
        }

        // إعداد بيانات EmailJS
        const templateParams = isReport
            ? { report_title, report_details }
            : { reason, expertise, hacking_fields: hacking_fields || 'لا توجد خيارات مختارة' };

        const templateId = isReport
            ? process.env.EMAILJS_TEMPLATE_REPORT
            : process.env.EMAILJS_TEMPLATE_CONTACT;

        await emailjs.send(
            process.env.EMAILJS_SERVICE_ID,
            templateId,
            templateParams,
            {
                publicKey: process.env.EMAILJS_PUBLIC_KEY,
                privateKey: process.env.EMAILJS_PRIVATE_KEY
            }
        );

        return {
            statusCode: 200,
            body: JSON.stringify({ message: 'تم إرسال الطلب بنجاح!' }),
        };
    } catch (error) {
        console.error('خطأ أثناء معالجة الطلب:', error.message, error.stack);
        return {
            statusCode: 500,
            body: JSON.stringify({ error: `حدث خطأ: ${error.message}` }),
        };
    }
};