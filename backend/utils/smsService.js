// utils/smsService.js
const twilio = require('twilio');

let twilioClient;

const getTwilioClient = () => {
  if (!twilioClient && process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
    twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
  }
  return twilioClient;
};

const sendSMS = async ({ to, body }) => {
  const client = getTwilioClient();

  if (!client) {
    console.warn('⚠️ Twilio not configured. SMS would have sent to:', to, '→', body);
    return { sid: 'mock-sid', status: 'mocked' };
  }

  try {
    const message = await client.messages.create({
      body,
      from: process.env.TWILIO_PHONE_NUMBER,
      to,
    });
    console.log(`📱 SMS sent to ${to}: ${message.sid}`);
    return message;
  } catch (err) {
    console.error('SMS send failed:', err);
    throw err;
  }
};

module.exports = { sendSMS };
