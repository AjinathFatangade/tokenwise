import { createReportSchema, publicIdParamSchema } from '../schemas/workloadSchemas.js';
import { analyzeWorkloads } from '../services/costEngine.js';
import { getPublicReportById, saveReport } from '../services/reportService.js';
import { getEnv } from '../config/env.js';
import { renderReportMetaHtml } from '../utils/ogMeta.js';

export async function createReport(req, res) {
  const { title, workloads, options } = createReportSchema.parse(req.body);
  // Always re-run deterministic calculation on the server; never trust client totals.
  const analysis = analyzeWorkloads(workloads, options);
  const saved = await saveReport({ title, workloads, analysis });

  const { frontendUrl, backendUrl } = getEnv();
  const shareUrl = `${frontendUrl.replace(/\/$/, '')}/report/${saved.publicId}`;
  const metaShareUrl = `${backendUrl.replace(/\/$/, '')}/report/${saved.publicId}`;

  res.status(201).json({
    success: true,
    data: {
      report: saved,
      shareUrl,
      metaShareUrl,
    },
  });
}

export async function getPublicReport(req, res) {
  const publicId = publicIdParamSchema.parse(req.params.publicId);
  const report = await getPublicReportById(publicId);

  if (!report) {
    return res.status(404).json({
      success: false,
      code: 'REPORT_NOT_FOUND',
      message: 'This report could not be found or is no longer available.',
    });
  }

  return res.status(200).json({
    success: true,
    data: { report },
  });
}

export async function getReportMetaPage(req, res) {
  const parsed = publicIdParamSchema.safeParse(req.params.publicId);
  if (!parsed.success) {
    return res
      .status(400)
      .type('html')
      .send('<!doctype html><html><head><title>Invalid Report Link — TokenWise</title></head><body><h1>Invalid report link</h1></body></html>');
  }

  try {
    const report = await getPublicReportById(parsed.data);
    if (!report) {
      return res
        .status(404)
        .type('html')
        .send('<!doctype html><html><head><title>Report Not Found — TokenWise</title><meta name="robots" content="noindex" /></head><body><h1>Report not found</h1></body></html>');
    }

    const { frontendUrl, backendUrl } = getEnv();
    const html = renderReportMetaHtml({ publicReport: report, frontendUrl, backendUrl });
    return res.status(200).type('html').send(html);
  } catch {
    return res
      .status(503)
      .type('html')
      .send('<!doctype html><html><head><title>TokenWise Report</title></head><body><h1>Report temporarily unavailable</h1></body></html>');
  }
}
