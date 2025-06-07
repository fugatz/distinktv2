import nodemailer from 'nodemailer';

export async function createTransporter(): Promise<nodemailer.Transporter> {
  // Check for required environment variables
  const gmailUser = process.env.GMAIL_USER;
  const gmailPassword = process.env.GMAIL_APP_PASSWORD;

  if (!gmailUser || !gmailPassword) {
    throw new Error('Gmail credentials not configured. Please set GMAIL_USER and GMAIL_APP_PASSWORD environment variables.');
  }

  // Create transporter using Gmail SMTP
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: gmailUser,
      pass: gmailPassword,
    },
    secure: true, // Use TLS
    port: 465,
  });

  // Verify connection
  try {
    await transporter.verify();
    console.log('Gmail SMTP connection verified successfully');
    return transporter;
  } catch (error) {
    console.error('Gmail SMTP connection failed:', error);
    throw new Error('Failed to connect to Gmail SMTP. Please check your credentials.');
  }
}