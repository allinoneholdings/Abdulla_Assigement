import nodemailer from 'nodemailer';

interface EmailOptions {
  email: string;
  subject: string;
  message: string;
  html?: string;
}

const sendEmail = async (options: EmailOptions): Promise<void> => {
  // Gmail transporter using App Password
  // Generate an App Password at: https://myaccount.google.com/apppasswords
  const transporter = nodemailer.createTransport({
    service: 'gmail',           // Automatically uses smtp.gmail.com:465 with SSL
    auth: {
      user: process.env.SMTP_EMAIL,     // Your Gmail address
      pass: process.env.SMTP_PASSWORD,  // 16-character App Password (spaces are ok)
    },
  });

  const senderName  = process.env.FROM_NAME  || 'Room Booking System';
  const senderEmail = process.env.FROM_EMAIL || process.env.SMTP_EMAIL || '';

  const mailOptions = {
    from: `"${senderName}" <${senderEmail}>`,
    to: options.email,
    subject: options.subject,
    text: options.message,
    html: options.html,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log(`[email] Sent to ${options.email} — messageId: ${info.messageId}`);
  } catch (err: any) {
    console.error(`[email] Failed to send to ${options.email}:`, err.message);
    throw err; // Re-throw so the caller can handle it
  }
};

export default sendEmail;
