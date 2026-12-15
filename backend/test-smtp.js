import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

console.log('Testing SMTP Configuration...\n');
console.log('SMTP Host:', process.env.SMTP_HOST);
console.log('SMTP Port:', process.env.SMTP_PORT);
console.log('SMTP User:', process.env.SMTP_USER);
console.log('Password:', process.env.SMTP_PASS ? '***configured***' : 'NOT SET');
console.log('\n');

// Create transporter
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: parseInt(process.env.SMTP_PORT),
  secure: true, // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

// Test connection
console.log('Testing SMTP connection...\n');

transporter.verify(function (error, success) {
  if (error) {
    console.log('❌ SMTP Connection FAILED:');
    console.log(error);
  } else {
    console.log('✅ SMTP Server is ready to send emails!');
    console.log('\nSending test email...\n');
    
    // Send test email
    const mailOptions = {
      from: `"Kustom Koats" <${process.env.SMTP_USER}>`,
      to: process.env.ADMIN_EMAIL, // Send to admin email
      subject: 'SMTP Test Email - Kustom Koats',
      html: `
        <h2>SMTP Test Email</h2>
        <p>This is a test email to verify SMTP configuration.</p>
        <p><strong>Sent from:</strong> ${process.env.SMTP_USER}</p>
        <p><strong>SMTP Host:</strong> ${process.env.SMTP_HOST}</p>
        <p><strong>Test Time:</strong> ${new Date().toLocaleString()}</p>
        <hr>
        <p style="color: green;">✅ If you received this email, your SMTP is working correctly!</p>
      `,
    };

    transporter.sendMail(mailOptions, (error, info) => {
      if (error) {
        console.log('❌ Email Send FAILED:');
        console.log(error);
      } else {
        console.log('✅ Test Email Sent Successfully!');
        console.log('Message ID:', info.messageId);
        console.log(`Email sent to: ${process.env.ADMIN_EMAIL}`);
        console.log('\nCheck your inbox at:', process.env.ADMIN_EMAIL);
      }
      process.exit();
    });
  }
});
