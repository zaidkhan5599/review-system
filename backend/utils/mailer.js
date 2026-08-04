const nodemailer = require('nodemailer');
require('dotenv').config();

/**
 * Sends an OTP email. Uses SMTP if config exists, otherwise logs to console.
 * @param {string} toEmail - Recipient email
 * @param {string} otp - 6-digit OTP code
 * @param {string} purpose - 'SIGNUP_VERIFICATION' or 'PASSWORD_RESET'
 */
async function sendOtpEmail(toEmail, otp, purpose) {
  const isReset = purpose === 'PASSWORD_RESET';
  const subject = isReset 
    ? 'Reset Your Password - Genuine Reviews' 
    : 'Verify Your Email Address - Genuine Reviews';
  
  const heading = isReset ? 'Reset Your Password' : 'Confirm Your Sign Up';
  const introText = isReset
    ? 'We received a request to reset your password. Use the verification code below to proceed.'
    : 'Thank you for registering with Genuine Reviews! Please verify your email address to activate your account.';
  
  const footerText = isReset
    ? 'If you did not request a password reset, you can safely ignore this email.'
    : 'If you did not register for a Genuine Reviews account, please ignore this email.';

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>${subject}</title>
      <style>
        body {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          background-color: #FAF9F6;
          color: #111111;
          margin: 0;
          padding: 20px;
        }
        .container {
          max-width: 550px;
          margin: 0 auto;
          background-color: #ffffff;
          border: 1px solid #EAE5DF;
          border-radius: 12px;
          overflow: hidden;
          box-shadow: 0 4px 20px rgba(0,0,0,0.02);
        }
        .header {
          background-color: #111111;
          color: #ffffff;
          padding: 30px;
          text-align: center;
        }
        .header h1 {
          margin: 0;
          font-size: 24px;
          font-weight: 700;
          letter-spacing: -0.01em;
        }
        .content {
          padding: 40px 30px;
          text-align: center;
        }
        .intro {
          font-size: 15px;
          line-height: 1.6;
          color: #706B64;
          margin-bottom: 30px;
        }
        .otp-box {
          background-color: #FAF8F5;
          border: 1.5px dashed #C5A880;
          border-radius: 8px;
          padding: 20px;
          display: inline-block;
          margin: 20px auto;
        }
        .otp-code {
          font-family: 'Courier New', Courier, monospace;
          font-size: 36px;
          font-weight: 700;
          letter-spacing: 6px;
          color: #111111;
          margin: 0;
        }
        .expiry {
          font-size: 12px;
          color: #D97706;
          margin-top: 10px;
          font-weight: 600;
        }
        .footer {
          background-color: #FAF8F5;
          padding: 20px 30px;
          border-top: 1px solid #EAE5DF;
          font-size: 12px;
          color: #706B64;
          line-height: 1.5;
          text-align: center;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>Genuine Reviews</h1>
        </div>
        <div class="content">
          <h2>${heading}</h2>
          <p class="intro">${introText}</p>
          <div class="otp-box">
            <p class="otp-code">${otp}</p>
            <p class="expiry">Valid for 10 minutes</p>
          </div>
        </div>
        <div class="footer">
          <p>${footerText}</p>
          <p>&copy; ${new Date().getFullYear()} Genuine Reviews. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  // Read config variables
  const host = process.env.SMTP_HOST || process.env.EMAIL_HOST;
  const port = process.env.SMTP_PORT || process.env.EMAIL_PORT;
  const user = process.env.SMTP_USER || process.env.EMAIL_USER;
  const pass = process.env.SMTP_PASS || process.env.EMAIL_PASS;
  const from = process.env.SMTP_FROM || process.env.EMAIL_FROM || '"Genuine Reviews" <noreply@genuinereviews.com>';

  if (host && user && pass) {
    try {
      const transporter = nodemailer.createTransport({
        host: host,
        port: parseInt(port || '587', 10),
        secure: parseInt(port || '587', 10) === 465, // true for 465, false for other ports
        auth: {
          user: user,
          pass: pass,
        },
      });

      const mailOptions = {
        from: from,
        to: toEmail,
        subject: subject,
        html: htmlContent,
      };

      const info = await transporter.sendMail(mailOptions);
      console.log(`Email successfully sent to ${toEmail}. Message ID: ${info.messageId}`);
      return info;
    } catch (error) {
      console.error(`Failed to send email via SMTP to ${toEmail}:`, error);
      // Fallback to console logging if SMTP fails
      logToConsole(toEmail, otp, purpose, true);
      return { error: error.message, fallback: true };
    }
  } else {
    // No SMTP config: Log OTP to console in a prominent mock email block
    logToConsole(toEmail, otp, purpose, false);
    return { mock: true };
  }
}

function logToConsole(toEmail, otp, purpose, isFallback) {
  const divider = '='.repeat(60);
  console.log('\n' + divider);
  console.log(` ${isFallback ? '[FALLBACK EMAIL LOG]' : '[MOCK EMAIL LOG]'} `);
  console.log(` To:      ${toEmail}`);
  console.log(` Subject: ${purpose === 'PASSWORD_RESET' ? 'Reset Your Password' : 'Verify Your Email Address'} - Genuine Reviews`);
  console.log(` Purpose: ${purpose}`);
  console.log(` OTP Code: ${otp}`);
  console.log(` Status:   Valid for 10 minutes`);
  console.log(divider + '\n');
}

module.exports = {
  sendOtpEmail,
};
