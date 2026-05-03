import nodemailer from "nodemailer";
import { logger } from "./logger";

const transporter = nodemailer.createTransport({
  service: "gmail",
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_APP_PASSWORD,
  },
});

export async function sendOtpEmail(to: string, name: string, otp: string): Promise<void> {
  if (!process.env.GMAIL_USER || process.env.GMAIL_USER === "dummy@gmail.com") {
    logger.info({ to, otp }, "Email skipped (dummy credentials) — OTP logged here for dev");
    return;
  }
  await transporter.sendMail({
    from: `"Studio Portal" <${process.env.GMAIL_USER}>`,
    to,
    subject: "Your password reset code",
    html: `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
        <h2>Password Reset</h2>
        <p>Hi ${name},</p>
        <p>Your one-time reset code is:</p>
        <div style="font-size: 32px; font-weight: bold; letter-spacing: 8px; padding: 16px; background: #f5f5f5; border-radius: 8px; text-align: center;">${otp}</div>
        <p>This code expires in 15 minutes. If you didn't request this, you can safely ignore this email.</p>
      </div>
    `,
  });
}

export async function sendWelcomeEmail(to: string, name: string, tempPassword: string): Promise<void> {
  if (!process.env.GMAIL_USER || process.env.GMAIL_USER === "dummy@gmail.com") {
    logger.info({ to, tempPassword }, "Welcome email skipped (dummy credentials)");
    return;
  }
  await transporter.sendMail({
    from: `"Studio Portal" <${process.env.GMAIL_USER}>`,
    to,
    subject: "Your client portal access",
    html: `
      <div style="font-family: sans-serif; max-width: 480px; margin: 0 auto;">
        <h2>Welcome to the Studio Portal</h2>
        <p>Hi ${name},</p>
        <p>Your account has been created. You can log in with:</p>
        <ul>
          <li><strong>Email:</strong> ${to}</li>
          <li><strong>Temporary password:</strong> <code>${tempPassword}</code></li>
        </ul>
        <p>Please change your password after your first login.</p>
      </div>
    `,
  });
}
