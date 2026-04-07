// utils/emailService.js
const nodemailer = require('nodemailer');

let transporter;

const getTransporter = () => {
  if (transporter) return transporter;

  if (process.env.NODE_ENV === 'test' || process.env.NODE_ENV === 'development') {
    // Use Ethereal for development (fake SMTP)
    transporter = nodemailer.createTransport({
      host: 'smtp.ethereal.email',
      port: 587,
      auth: {
        user: process.env.DEV_EMAIL_USER || 'test@ethereal.email',
        pass: process.env.DEV_EMAIL_PASS || 'testpassword',
      },
    });
  } else {
    // Production: Resend SMTP
    transporter = nodemailer.createTransport({
      host: 'smtp.resend.com',
      port: 465,
      secure: true,
      auth: {
        user: 'resend',
        pass: process.env.RESEND_API_KEY,
      },
    });
  }

  return transporter;
};

const sendEmail = async ({ to, subject, html, text }) => {
  try {
    const info = await getTransporter().sendMail({
      from: `"${process.env.EMAIL_FROM_NAME || 'NagaGuno'}" <${process.env.EMAIL_FROM || 'noreply@nagaguno.com'}>`,
      to,
      subject,
      html,
      text,
    });
    console.log(`✉️ Email sent to ${to}: ${info.messageId}`);
    return info;
  } catch (err) {
    console.error('Email send failed:', err);
    throw err;
  }
};

module.exports = { sendEmail };

// ─────────────────────────────────────────────
// utils/smsService.js (in same file for brevity)
// ─────────────────────────────────────────────
