import { getMailTransporter } from '../config/email.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { escapeHtml } from '../utils/security.js';

function renderEmailShell({ title, previewText, bodyHtml }) {
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#faf8f4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#171c19;">
    <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(previewText)}</div>
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:36px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;background-color:#ffffff;border:1px solid #e5e2d9;border-radius:16px;overflow:hidden;">
            <tr>
              <td style="background-color:#0b2e22;padding:24px 32px;color:#ffffff;">
                <span style="font-size:18px;font-weight:700;letter-spacing:-0.02em;">BriefReady AI</span>
                <div style="font-size:12px;color:#a7f3d0;margin-top:4px;">Clarify first. Build with confidence.</div>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                ${bodyHtml}
              </td>
            </tr>
            <tr>
              <td style="background-color:#f6f3ec;border-top:1px solid #e5e2d9;padding:18px 32px;font-size:12px;color:#6c736e;">
                If you did not request this email, you can safely ignore it. Never share verification codes or reset links with anyone.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

async function sendMail({ to, subject, text, html }) {
  const transporter = getMailTransporter();

  if (!transporter) {
    throw new ApiError(
      503,
      'Email delivery service is not configured yet. Please set SMTP_HOST, SMTP_USER, and SMTP_PASS in server/.env.',
      null,
      'EMAIL_SERVICE_NOT_CONFIGURED'
    );
  }

  try {
    await transporter.sendMail({
      from: `"${env.email.fromName}" <${env.email.fromAddress}>`,
      to,
      subject,
      text,
      html,
    });
  } catch (err) {
    console.error('[email] Failed to send email:', err.message);
    throw new ApiError(
      502,
      'Failed to send email. Please verify your SMTP configuration and try again.',
      null,
      'EMAIL_DELIVERY_FAILED'
    );
  }
}

export async function sendVerificationOtpEmail({ to, name, otp, expiresMinutes }) {
  const safeName = escapeHtml(name);
  const safeOtp = escapeHtml(otp);

  const html = renderEmailShell({
    title: 'Verify your BriefReady AI email',
    previewText: `Your BriefReady AI verification code is ${otp}`,
    bodyHtml: `
      <h1 style="margin:0 0 12px;font-size:22px;font-weight:600;color:#0b2e22;">Verify your email address</h1>
      <p style="margin:0 0 20px;font-size:14px;line-height:1.6;color:#48504b;">
        Hi ${safeName}, thanks for signing up for BriefReady AI. Enter the six-digit verification code below to activate your account.
      </p>
      <div style="background-color:#ecfdf5;border:1px solid #a7f3d0;border-radius:12px;padding:18px;text-align:center;margin:0 0 20px;">
        <span style="font-size:32px;font-weight:700;letter-spacing:0.28em;color:#0b2e22;font-variant-numeric:tabular-nums;">${safeOtp}</span>
      </div>
      <p style="margin:0;font-size:13px;line-height:1.6;color:#6c736e;">
        This code expires in <strong>${escapeHtml(expiresMinutes)} minutes</strong>. For security, repeated incorrect attempts will invalidate the code.
      </p>
    `,
  });

  const text = [
    `Hi ${name},`,
    '',
    `Your BriefReady AI verification code is: ${otp}`,
    `This code expires in ${expiresMinutes} minutes.`,
    '',
    'If you did not create an account, you can safely ignore this email.',
  ].join('\n');

  await sendMail({
    to,
    subject: 'Verify your BriefReady AI email address',
    text,
    html,
  });
}

export async function sendPasswordResetEmail({ to, name, resetUrl, expiresMinutes }) {
  const safeName = escapeHtml(name);
  const safeUrl = escapeHtml(resetUrl);

  const html = renderEmailShell({
    title: 'Reset your BriefReady AI password',
    previewText: 'Use this secure link to reset your BriefReady AI password.',
    bodyHtml: `
      <h1 style="margin:0 0 12px;font-size:22px;font-weight:600;color:#0b2e22;">Reset your password</h1>
      <p style="margin:0 0 22px;font-size:14px;line-height:1.6;color:#48504b;">
        Hi ${safeName}, we received a request to reset the password for your BriefReady AI account. Click the button below to choose a new password.
      </p>
      <div style="margin:0 0 24px;">
        <a href="${safeUrl}" style="display:inline-block;background-color:#0b2e22;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:12px 24px;border-radius:8px;">
          Reset Password
        </a>
      </div>
      <p style="margin:0 0 12px;font-size:13px;line-height:1.6;color:#6c736e;">
        This link expires in <strong>${escapeHtml(expiresMinutes)} minutes</strong> and can only be used once.
      </p>
      <p style="margin:0;font-size:12px;line-height:1.5;color:#6c736e;word-break:break-all;">
        Or copy and paste this URL into your browser:<br />
        <a href="${safeUrl}" style="color:#059669;">${safeUrl}</a>
      </p>
    `,
  });

  const text = [
    `Hi ${name},`,
    '',
    'We received a request to reset your BriefReady AI password.',
    `Reset your password using this link (expires in ${expiresMinutes} minutes):`,
    resetUrl,
    '',
    'If you did not request a password reset, you can safely ignore this email.',
  ].join('\n');

  await sendMail({
    to,
    subject: 'Reset your BriefReady AI password',
    text,
    html,
  });
}

export async function sendPasswordChangedEmail({ to, name }) {
  const safeName = escapeHtml(name);

  const html = renderEmailShell({
    title: 'Your BriefReady AI password was changed',
    previewText: 'Confirmation that your BriefReady AI password was updated.',
    bodyHtml: `
      <h1 style="margin:0 0 12px;font-size:22px;font-weight:600;color:#0b2e22;">Password updated</h1>
      <p style="margin:0;font-size:14px;line-height:1.6;color:#48504b;">
        Hi ${safeName}, this confirms that your BriefReady AI password was successfully changed. Previous sessions have been signed out for your security.
      </p>
    `,
  });

  const text = `Hi ${name},\n\nYour BriefReady AI password was successfully changed. Previous sessions have been signed out for your security.`;

  await sendMail({
    to,
    subject: 'Your BriefReady AI password was changed',
    text,
    html,
  });
}
