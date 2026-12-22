/**
 * Escape text safely for HTML attribute / element interpolation to prevent XSS.
 */
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatUsd(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '$0.00';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: num >= 100 ? 0 : 2,
  }).format(num);
}

/**
 * Render an HTML document containing Open Graph and Twitter/X card metadata
 * for social crawlers (Slack, LinkedIn, X, Discord, etc.) before redirecting
 * interactive browsers to the React SPA public report route.
 *
 * STRICT PRIVACY: Never includes email addresses, company names, roles, or internal IDs.
 */
export function renderReportMetaHtml({ publicReport, frontendUrl, backendUrl }) {
  const safePublicId = escapeHtml(publicReport.publicId);
  const title = publicReport.title
    ? `${publicReport.title} — TokenWise`
    : 'LLM Cost Optimization Report — TokenWise';

  const monthlySavings = formatUsd(publicReport.monthlySavings);
  const annualSavings = formatUsd(publicReport.annualSavings);
  const currentCost = formatUsd(publicReport.currentCost);
  const savingsPct = Number(publicReport.savingsPercentage || 0).toFixed(1);

  const description = `Estimated savings: ${monthlySavings}/mo (${savingsPct}% off ${currentCost}/mo, ${annualSavings}/yr). Deterministic analysis powered by TokenWise.`;

  const spaUrl = `${frontendUrl.replace(/\/$/, '')}/report/${encodeURIComponent(publicReport.publicId)}`;
  const canonicalUrl = `${backendUrl.replace(/\/$/, '')}/report/${encodeURIComponent(publicReport.publicId)}`;

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />

    <!-- Open Graph -->
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="TokenWise — LLM Cost Optimizer" />
    <meta property="og:title" content="${escapeHtml(title)}" />
    <meta property="og:description" content="${escapeHtml(description)}" />
    <meta property="og:url" content="${escapeHtml(spaUrl)}" />

    <!-- Twitter / X Card -->
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(title)}" />
    <meta name="twitter:description" content="${escapeHtml(description)}" />

    <meta http-equiv="refresh" content="0;url=${escapeHtml(spaUrl)}" />
  </head>
  <body style="background:#090D16;color:#f1f5f9;font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;padding:24px;">
    <main style="max-width:520px;text-align:center;">
      <h1 style="font-size:1.5rem;margin-bottom:8px;">${escapeHtml(title)}</h1>
      <p style="color:#94a3b8;line-height:1.5;margin-bottom:20px;">${escapeHtml(description)}</p>
      <a href="${escapeHtml(spaUrl)}" style="display:inline-block;background:#10b981;color:#020617;padding:10px 20px;border-radius:8px;font-weight:600;text-decoration:none;">
        Open Interactive Report (${safePublicId})
      </a>
    </main>
  </body>
</html>`;
}
