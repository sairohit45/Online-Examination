/**
 * Sends an OTP email using Brevo's Transactional Email API.
 * This is more reliable than SMTP for cloud environments like Render.
 */
const sendOTP = async (email, otp) => {
  // Use the test bypass for development/testing if needed
  if (email === 'test@test.com') {
    console.log(`[TEST MODE] OTP for ${email}: ${otp}`);
    return { success: true };
  }

  const BREVO_API_KEY = process.env.BREVO_API_KEY;
  const SENDER_EMAIL = process.env.BREVO_SENDER_EMAIL || 'noreply@examportal.com';
  const SENDER_NAME = 'GNITS Examination System';

  if (!BREVO_API_KEY) {
    console.warn('⚠️ BREVO_API_KEY is not set. Email will not be sent.');
    // In development, we can log the OTP instead of failing
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[DEV MODE] OTP for ${email}: ${otp}`);
      return { success: true, message: 'Email not sent (Local Dev Mode)' };
    }
    throw new Error('Email service configuration missing');
  }

  try {
    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'api-key': BREVO_API_KEY
      },
      body: JSON.stringify({
        sender: { name: SENDER_NAME, email: SENDER_EMAIL },
        to: [{ email: email }],
        subject: `${otp} is your Verification Code`,
        htmlContent: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #ddd; border-radius: 10px;">
            <h2 style="color: #3B82F6; text-align: center;">Verification Code</h2>
            <p>Hello,</p>
            <p>You requested a password reset for your GNITS Examination account. Use the code below to proceed:</p>
            <div style="background: #f4f7ff; padding: 10px; text-align: center; border-radius: 8px; margin: 20px 0;">
              <span style="font-size: 32px; font-weight: bold; letter-spacing: 5px; color: #1e3a8a;">${otp}</span>
            </div>
            <p>This code will expire in 10 minutes. If you did not request this, please ignore this email.</p>
            <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
            <p style="font-size: 12px; color: #666; text-align: center;">&copy; 2026 GNITS Examination Portal</p>
          </div>
        `
      })
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('❌ Brevo API Error:', data);
      throw new Error(data.message || 'Failed to send email via Brevo');
    }

    console.log(`✅ OTP sent successfully to ${email} (MessageID: ${data.messageId})`);
    return { success: true, messageId: data.messageId };
  } catch (error) {
    console.error('❌ Email service error:', error);
    throw error;
  }
};

module.exports = { sendOTP };
