/**
 * OTP Delivery Utility (Twilio SMS, Twilio WhatsApp, Meta WhatsApp Cloud API, WhatsApp Web QR, Console Fallback)
 *
 * Supports:
 * 1) Twilio SMS REST API via TWILIO_ACCOUNT_SID + TWILIO_AUTH_TOKEN + TWILIO_SMS_FROM (or TWILIO_PHONE_NUMBER / TWILIO_MESSAGING_SERVICE_SID)
 * 2) Twilio WhatsApp REST API via TWILIO_ACCOUNT_SID + TWILIO_AUTH_TOKEN + TWILIO_WHATSAPP_FROM
 * 3) Meta WhatsApp Cloud API via WHATSAPP_API_URL + WHATSAPP_API_TOKEN / WHATSAPP_ACCESS_TOKEN
 * 4) Local WhatsApp Web Bridge via whatsapp-web.js QR scan
 * 5) Local Console Fallback (always logs OTP in server stdout for local testing)
 */

const { sendViaWhatsAppWeb } = require('./whatsappWebClient');

const normalizeWhatsAppNumber = (rawPhone = '') => {
  const cleaned = String(rawPhone || '').trim().replace(/[^\d+]/g, '');
  if (!cleaned) return '';

  // Convert Pakistani local 03XX... format to +923XX...
  if (cleaned.startsWith('03') && cleaned.length >= 11) {
    return `+92${cleaned.slice(1)}`;
  }
  if (cleaned.startsWith('92') && !cleaned.startsWith('+')) {
    return `+${cleaned}`;
  }
  if (!cleaned.startsWith('+')) {
    return `+${cleaned}`;
  }
  return cleaned;
};

const maskWhatsAppNumber = (rawPhone = '') => {
  const normalized = normalizeWhatsAppNumber(rawPhone);
  if (!normalized) return '';
  if (normalized.length <= 6) return normalized;
  const prefix = normalized.slice(0, 4);
  const suffix = normalized.slice(-4);
  const stars = '*'.repeat(Math.max(3, normalized.length - 8));
  return `${prefix}${stars}${suffix}`;
};

const buildOtpMessageBody = ({ otpCode, recipientName = '', buyerName = '', accountType = '' }) => {
  const displayName = recipientName || buyerName || 'Member';
  const prefix = accountType ? `Trusify ${accountType} 2FA Verification` : 'Trusify 2FA Verification';
  return `${prefix}: Hi ${displayName}, your 6-digit verification code is ${otpCode}. It expires in 5 minutes.`;
};

const sendViaMetaCloudApi = async ({ to, otpCode, buyerName, recipientName, accountType }) => {
  const apiUrl = process.env.WHATSAPP_API_URL;
  const accessToken =
    process.env.WHATSAPP_API_TOKEN ||
    process.env.WHATSAPP_ACCESS_TOKEN ||
    process.env.WHATSAPP_TOKEN;
  if (!apiUrl || !accessToken) {
    return { sent: false, reason: 'not-configured' };
  }

  const recipientDigits = to.replace(/^\+/, '');
  const bodyPayload = {
    messaging_product: 'whatsapp',
    to: recipientDigits,
    type: 'text',
    text: {
      preview_url: false,
      body: buildOtpMessageBody({ otpCode, buyerName, recipientName, accountType }),
    },
  };

  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify(bodyPayload),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`WhatsApp Cloud API error (${response.status}): ${errText}`);
  }

  return { sent: true, provider: 'whatsapp-cloud-api' };
};

const postTwilioMessage = async ({ accountSid, authToken, params, label }) => {
  const endpoint = `https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`;
  const authHeader = Buffer.from(`${accountSid}:${authToken}`).toString('base64');
  const form = new URLSearchParams(params);

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Authorization: `Basic ${authHeader}`,
    },
    body: form.toString(),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`${label} error (${response.status}): ${errText}`);
  }
};

const sendViaTwilioSms = async ({ to, otpCode, buyerName, recipientName, accountType }) => {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromNumber = process.env.TWILIO_SMS_FROM || process.env.TWILIO_PHONE_NUMBER;
  const messagingServiceSid = process.env.TWILIO_MESSAGING_SERVICE_SID;
  if (!accountSid || !authToken || (!fromNumber && !messagingServiceSid)) {
    return { sent: false, reason: 'not-configured' };
  }

  const params = {
    To: to.replace(/^whatsapp:/, ''),
    Body: buildOtpMessageBody({ otpCode, buyerName, recipientName, accountType }),
    ...(messagingServiceSid
      ? { MessagingServiceSid: messagingServiceSid }
      : { From: fromNumber.replace(/^whatsapp:/, '') }),
  };

  await postTwilioMessage({
    accountSid,
    authToken,
    params,
    label: 'Twilio SMS API',
  });

  return { sent: true, provider: 'twilio-sms' };
};

const sendViaTwilioWhatsApp = async ({ to, otpCode, buyerName, recipientName, accountType }) => {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromNumber = process.env.TWILIO_WHATSAPP_FROM;
  if (!accountSid || !authToken || !fromNumber) {
    return { sent: false, reason: 'not-configured' };
  }

  await postTwilioMessage({
    accountSid,
    authToken,
    params: {
      From: fromNumber.startsWith('whatsapp:') ? fromNumber : `whatsapp:${fromNumber}`,
      To: to.startsWith('whatsapp:') ? to : `whatsapp:${to}`,
      Body: buildOtpMessageBody({ otpCode, buyerName, recipientName, accountType }),
    },
    label: 'Twilio WhatsApp API',
  });

  return { sent: true, provider: 'twilio-whatsapp' };
};

const sendWhatsAppOtp = async ({
  to,
  otpCode,
  buyerName = '',
  recipientName = '',
  accountType = '',
}) => {
  const normalizedPhone = normalizeWhatsAppNumber(to);
  if (!normalizedPhone) {
    throw new Error('A valid phone number is required.');
  }

  // Always log in server console for instant local testing
  console.log(`[2FA OTP for ${normalizedPhone}]: ${otpCode}`);

  try {
    const twilioSmsRes = await sendViaTwilioSms({
      to: normalizedPhone,
      otpCode,
      buyerName,
      recipientName,
      accountType,
    });
    if (twilioSmsRes.sent) {
      return {
        delivered: true,
        provider: twilioSmsRes.provider,
        normalizedPhone,
        maskedPhone: maskWhatsAppNumber(normalizedPhone),
      };
    }

    const twilioRes = await sendViaTwilioWhatsApp({
      to: normalizedPhone,
      otpCode,
      buyerName,
      recipientName,
      accountType,
    });
    if (twilioRes.sent) {
      return {
        delivered: true,
        provider: twilioRes.provider,
        normalizedPhone,
        maskedPhone: maskWhatsAppNumber(normalizedPhone),
      };
    }

    const metaRes = await sendViaMetaCloudApi({
      to: normalizedPhone,
      otpCode,
      buyerName,
      recipientName,
      accountType,
    });
    if (metaRes.sent) {
      return {
        delivered: true,
        provider: metaRes.provider,
        normalizedPhone,
        maskedPhone: maskWhatsAppNumber(normalizedPhone),
      };
    }

    const waWebRes = await sendViaWhatsAppWeb({
      to: normalizedPhone,
      body: buildOtpMessageBody({ otpCode, buyerName, recipientName, accountType }),
    });
    if (waWebRes.sent) {
      return {
        delivered: true,
        provider: waWebRes.provider,
        normalizedPhone,
        maskedPhone: maskWhatsAppNumber(normalizedPhone),
      };
    }
  } catch (err) {
    console.warn(`[2FA OTP Dispatch Warning] Falling back to console log: ${err.message}`);
  }

  return {
    delivered: true,
    provider: 'console-fallback',
    normalizedPhone,
    maskedPhone: maskWhatsAppNumber(normalizedPhone),
  };
};

module.exports = {
  sendWhatsAppOtp,
  normalizeWhatsAppNumber,
  maskWhatsAppNumber,
};
