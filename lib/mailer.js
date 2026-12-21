import nodemailer from "nodemailer";

// Sends mail through Resend over SMTP. Keep this file identical in Gigsar and
// gigsar-admin.
// Required env var: RESEND_API_KEY
// Optional: MAIL_FROM (defaults to support@gigsar.com; its domain must be
// verified in Resend), MAIL_FROM_NAME (defaults to "Gigsar")
let transporter;

function getTransporter() {
  if (!process.env.RESEND_API_KEY) {
    throw new Error("RESEND_API_KEY must be set to send email");
  }

  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: "smtp.resend.com",
      port: 465,
      secure: true,
      auth: { user: "resend", pass: process.env.RESEND_API_KEY },
    });
  }
  return transporter;
}

export async function sendMail({ to, subject, html, text, replyTo, bcc }) {
  return getTransporter().sendMail({
    from: `"${process.env.MAIL_FROM_NAME || "Gigsar"}" <${process.env.MAIL_FROM || "support@gigsar.com"}>`,
    to,
    bcc,
    replyTo,
    subject,
    html,
    text,
  });
}
