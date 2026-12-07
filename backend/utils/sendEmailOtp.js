const nodemailer = require('nodemailer');

const maskEmailAddress = (rawEmail = '') => {
  const email = String(rawEmail || '').trim().toLowerCase();
  const atIndex = email.indexOf('@');
  if (atIndex <= 0) return email;
  const local = email.slice(0, atIndex);
  const domain = email.slice(atIndex + 1);
  if (local.length <= 2) {
    return `${local[0]}*@${domain}`;
  }
  const stars = '*'.repeat(Math.min(5, Math.max(2, local.length - 2)));
  return `${local.slice(0, 2)}${stars}${local.slice(-1)}@${domain}`;
};

const isGmailSmtpConfigured = () => {
  const user = String(process.env.GMAIL_USER || '').trim();
  const pass = String(process.env.GMAIL_APP_PASSWORD || '').trim().replace(/\s+/g, '');
  if (!user || !pass) return false;
  if (user.includes('your-email') || pass.includes('your-app-password')) return false;
  return true;
};

const buildOtpEmailHtml = ({ otpCode, recipientName = 'Member', role = 'customer' }) => {
  const roleTitle = role === 'seller' ? 'Seller Storefront' : 'Buyer Account';
  return `
    <div style="font-family:Inter,Arial,sans-serif;background:#F8FAFC;padding:32px 16px;color:#0F172A;">
      <div style="max-width:500px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:16px;overflow:hidden;">
        <div style="background:#0F172A;padding:20px 24px;color:#FFFFFF;">
          <div style="display:inline-block;background:#FF5A1F;color:#FFFFFF;font-weight:800;font-size:16px;width:30px;height:30px;line-height:30px;text-align:center;border-radius:8px;vertical-align:middle;">T</div>
          <span style="font-size:18px;font-weight:800;margin-left:8px;vertical-align:middle;">Trusify</span>
        </div>
        <div style="padding:26px 24px;">
          <p style="margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:#FF5A1F;">
            One-Time Email Verification · ${roleTitle}
          </p>
          <h1 style="margin:0 0 12px;font-size:21px;font-weight:800;color:#0F172A;">
            Verify your email address
          </h1>
          <p style="margin:0 0 20px;font-size:14px;line-height:1.55;color:#475569;">
            Hi <strong>${recipientName || 'Member'}</strong>, enter this 6-digit verification code to activate your Trusify ${roleTitle.toLowerCase()}. After this one-time confirmation, you can sign in directly with your email and password.
          </p>
          <div style="background:#F8FAFC;border:1.5px dashed #CBD5E1;border-radius:12px;padding:18px;text-align:center;margin:0 0 20px;">
            <span style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:30px;font-weight:800;letter-spacing:0.22em;color:#0F172A;">
              ${otpCode}
            </span>
          </div>
          <p style="margin:0;font-size:12.5px;color:#64748B;">
            This code expires in <strong>10 minutes</strong>. If you did not request this account, you can safely ignore this email.
          </p>
        </div>
      </div>
    </div>
  `;
};

const sendEmailOtp = async ({ to, otpCode, recipientName = '', role = 'customer' }) => {
  const normalizedEmail = String(to || '').trim().toLowerCase();
  if (!normalizedEmail) {
    throw new Error('A valid recipient email address is required.');
  }

  const maskedEmail = maskEmailAddress(normalizedEmail);
  console.log(`[Email OTP for ${normalizedEmail}]: ${otpCode}`);

  if (isGmailSmtpConfigured()) {
    try {
      const gmailUser = String(process.env.GMAIL_USER).trim();
      const gmailAppPassword = String(process.env.GMAIL_APP_PASSWORD).trim().replace(/\s+/g, '');

      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: gmailUser,
          pass: gmailAppPassword,
        },
      });

      await transporter.sendMail({
        from: `"Trusify Verification" <${gmailUser}>`,
        to: normalizedEmail,
        subject: `Trusify — Verify your email (${otpCode})`,
        text: `Hi ${recipientName || 'Member'}, your 6-digit Trusify verification code is ${otpCode}. It expires in 10 minutes.`,
        html: buildOtpEmailHtml({ otpCode, recipientName, role }),
      });

      return {
        delivered: true,
        provider: 'gmail-smtp',
        maskedEmail,
      };
    } catch (err) {
      console.warn(`[Email OTP Warning] Gmail SMTP failed (${err.message}). Falling back to devOtpPreview.`);
    }
  }

  return {
    delivered: true,
    provider: 'console-fallback',
    maskedEmail,
    devOtpPreview: otpCode,
  };
};

module.exports = {
  sendEmailOtp,
  maskEmailAddress,
  isGmailSmtpConfigured,
};
