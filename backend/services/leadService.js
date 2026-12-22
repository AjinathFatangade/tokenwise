import { query } from '../database/db.js';
import { findInternalReportByPublicId } from './reportService.js';

/**
 * Persist a lead associated with a saved report, preventing duplicate entries
 * for the same (report_id, email) pair.
 */
export async function saveLead({ publicId, email, companyName, role, spendBand }) {
  const report = await findInternalReportByPublicId(publicId);
  if (!report) {
    const err = new Error('Saved report not found. Please save your report before submitting email.');
    err.status = 404;
    err.code = 'REPORT_NOT_FOUND';
    throw err;
  }

  // Check for existing submission to avoid duplicate emails/rows
  const existing = await query(
    `SELECT id FROM leads WHERE report_id = $1 AND LOWER(email) = LOWER($2) LIMIT 1`,
    [report.id, email]
  );

  if (existing.rowCount > 0) {
    return {
      duplicate: true,
      report,
    };
  }

  await query(
    `INSERT INTO leads (report_id, email, company_name, role, spend_band)
     VALUES ($1, $2, $3, $4, $5)`,
    [
      report.id,
      email,
      companyName || null,
      role || null,
      spendBand || null,
    ]
  );

  return {
    duplicate: false,
    report,
  };
}

/**
 * Persist a price-alert subscription (used when savings < $50/month).
 */
export async function savePriceAlert({ email, publicId, providers }) {
  let reportId = null;
  if (publicId) {
    const report = await findInternalReportByPublicId(publicId);
    reportId = report ? report.id : null;
  }

  const result = await query(
    `INSERT INTO price_alerts (report_id, email, providers)
     VALUES ($1, $2, $3)
     ON CONFLICT (email) DO UPDATE
       SET providers = EXCLUDED.providers,
           report_id = COALESCE(EXCLUDED.report_id, price_alerts.report_id)
     RETURNING (xmax = 0) AS inserted`,
    [reportId, email, JSON.stringify(providers || [])]
  );

  return {
    alreadySubscribed: !result.rows[0]?.inserted,
  };
}
