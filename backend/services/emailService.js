import { Resend } from 'resend';
import { getEnv } from '../config/env.js';
import { escapeHtml } from '../utils/ogMeta.js';

function formatCurrency(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  }).format(num);
}

/**
 * Send a transactional email containing the user's TokenWise report summary & share link.
 * Gracefully reports `sent: false` if RESEND_API_KEY or EMAIL_FROM is not configured.
 */
export async function sendReportEmail({ toEmail, report }) {
  const env = getEnv();

  if (!env.resendApiKey || !env.emailFrom) {
    return {
      sent: false,
      configured: false,
      reason: 'Email delivery is not configured on the server (set RESEND_API_KEY and EMAIL_FROM).',
    };
  }

  const resend = new Resend(env.resendApiKey);
  const reportUrl = `${env.frontendUrl.replace(/\/$/, '')}/report/${encodeURIComponent(report.public_id)}`;

  const currentCost = formatCurrency(report.current_cost);
  const optimizedCost = formatCurrency(report.optimized_cost);
  const monthlySavings = formatCurrency(report.monthly_savings);
  const annualSavings = formatCurrency(report.annual_savings);
  const pct = Number(report.savings_percentage || 0).toFixed(1);

  const html = `
    <div style="font-family:Inter,system-ui,sans-serif;background:#090D16;color:#f1f5f9;padding:32px 24px;">
      <div style="max-width:560px;margin:0 auto;background:#0f172a;border:1px solid #1e293b;border-radius:16px;padding:28px;">
        <p style="color:#34d399;font-size:12px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;margin:0 0 8px;">
          TokenWise Report
        </p>
        <h1 style="font-size:22px;margin:0 0 12px;color:#ffffff;">${escapeHtml(report.title)}</h1>
        <p style="color:#94a3b8;font-size:14px;line-height:1.5;margin:0 0 20px;">
          Here is the summary of your deterministic LLM cost optimization analysis. You can share the public link below—it never displays your email address or company details.
        </p>
        <table style="width:100%;border-collapse:collapse;margin-bottom:24px;">
          <tr>
            <td style="padding:10px;border:1px solid #1e293b;color:#94a3b8;font-size:13px;">Current monthly spend</td>
            <td style="padding:10px;border:1px solid #1e293b;color:#f8fafc;font-weight:600;text-align:right;">${currentCost}</td>
          </tr>
          <tr>
            <td style="padding:10px;border:1px solid #1e293b;color:#94a3b8;font-size:13px;">Optimized monthly spend</td>
            <td style="padding:10px;border:1px solid #1e293b;color:#34d399;font-weight:600;text-align:right;">${optimizedCost}</td>
          </tr>
          <tr>
            <td style="padding:10px;border:1px solid #1e293b;color:#94a3b8;font-size:13px;">Estimated monthly savings</td>
            <td style="padding:10px;border:1px solid #1e293b;color:#34d399;font-weight:700;text-align:right;">${monthlySavings} (${pct}%)</td>
          </tr>
          <tr>
            <td style="padding:10px;border:1px solid #1e293b;color:#94a3b8;font-size:13px;">Estimated annual savings</td>
            <td style="padding:10px;border:1px solid #1e293b;color:#ffffff;font-weight:700;text-align:right;">${annualSavings}</td>
          </tr>
        </table>
        <a href="${escapeHtml(reportUrl)}" style="display:inline-block;background:#10b981;color:#020617;text-decoration:none;font-weight:600;font-size:14px;padding:12px 20px;border-radius:8px;">
          View & Share Report
        </a>
        <p style="color:#64748b;font-size:12px;margin:20px 0 0;">
          Shareable link: <a href="${escapeHtml(reportUrl)}" style="color:#38bdf8;">${escapeHtml(reportUrl)}</a>
        </p>
      </div>
    </div>
  `;

  try {
    const result = await resend.emails.send({
      from: env.emailFrom,
      to: [toEmail],
      subject: `Your TokenWise Report: ${monthlySavings}/mo Estimated Savings`,
      html,
    });

    if (result?.error) {
      return {
        sent: false,
        configured: true,
        reason: result.error.message || 'Email provider rejected the request.',
      };
    }

    return {
      sent: true,
      configured: true,
      emailId: result?.data?.id || null,
    };
  } catch (err) {
    return {
      sent: false,
      configured: true,
      reason: err.message || 'Failed to send email.',
    };
  }
}
