const nodemailer = require("nodemailer");
const config = require("../config");
const db = require("../db/sql");

async function sendEmail(recipient, subject, body) {
  let sent = 0;
  let error = null;

  if (config.mail.enabled && config.mail.host) {
    try {
      const transporter = nodemailer.createTransport({
        host: config.mail.host,
        port: config.mail.port,
        secure: config.mail.secure,
        auth: config.mail.user
          ? { user: config.mail.user, pass: config.mail.pass }
          : undefined,
      });
      await transporter.sendMail({
        from: config.mail.from,
        to: recipient,
        subject,
        text: body,
      });
      sent = 1;
    } catch (err) {
      error = err.message || String(err);
    }
  }

  await db.execute(
    "INSERT INTO email_logs (recipient, subject, body, sent, error, created_at) VALUES (?, ?, ?, ?, ?, ?)",
    [recipient, subject, body, sent, error, db.utcNowSql()]
  );
  return Boolean(sent);
}

module.exports = { sendEmail };
