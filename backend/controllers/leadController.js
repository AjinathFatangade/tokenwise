import { leadCaptureSchema } from '../schemas/workloadSchemas.js';
import { saveLead } from '../services/leadService.js';
import { sendReportEmail } from '../services/emailService.js';

export async function createLead(req, res) {
  const payload = leadCaptureSchema.parse(req.body);
  const { duplicate, report } = await saveLead(payload);

  if (duplicate) {
    return res.status(200).json({
      success: true,
      duplicate: true,
      message: 'This report has already been saved for that email address.',
      emailSent: false,
    });
  }

  const emailResult = await sendReportEmail({
    toEmail: payload.email,
    report,
  });

  return res.status(201).json({
    success: true,
    duplicate: false,
    emailSent: emailResult.sent,
    emailConfigured: emailResult.configured,
    message: emailResult.sent
      ? 'Report saved and emailed successfully.'
      : emailResult.configured
        ? 'Report saved, though we could not send the email right now. Use the share link instead.'
        : 'Report saved. Email delivery is not configured yet—use the share link directly.',
  });
}
