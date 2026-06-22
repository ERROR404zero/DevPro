// public/netlify/functions/verify-turnstile.js
const fetch = require('node-fetch');

exports.handler = async (event) => {
  try {
    const { token } = JSON.parse(event.body);
    if (!token) {
      return {
        statusCode: 400,
        body: JSON.stringify({ success: false, error: 'لم يتم توفير رمز Turnstile.' })
      };
    }

    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        secret: process.env.TURNSTILE_SECRET_KEY,
        response: token
      })
    });

    const result = await response.json();
    if (result.success) {
      return {
        statusCode: 200,
        body: JSON.stringify({ success: true })
      };
    } else {
      return {
        statusCode: 400,
        body: JSON.stringify({ 
          success: false, 
          error: 'فشل التحقق من Turnstile.', 
          errorCodes: result['error-codes'] || ['غير محدد']
        })
      };
    }
  } catch (error) {
    console.error('خطأ في التحقق من Turnstile:', error.message);
    return {
      statusCode: 500,
      body: JSON.stringify({ 
        success: false, 
        error: `خطأ في الخادم: ${error.message}` 
      })
    };
  }
};