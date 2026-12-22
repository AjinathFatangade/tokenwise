import { Router } from 'express';
import { getHealth } from '../controllers/healthController.js';
import { getCatalog } from '../controllers/catalogController.js';
import { extractWorkload } from '../controllers/aiController.js';
import { validateWorkloads } from '../controllers/workloadController.js';
import { analyzeCost } from '../controllers/costController.js';
import { createReport, getPublicReport } from '../controllers/reportController.js';
import { createLead } from '../controllers/leadController.js';
import { createPriceAlert } from '../controllers/priceAlertController.js';
import {
  aiExtractionLimiter,
  leadAndReportLimiter,
} from '../middleware/rateLimiters.js';

const router = Router();

router.get('/health', getHealth);
router.get('/catalog', getCatalog);

router.post('/ai/extract-workload', aiExtractionLimiter, extractWorkload);
router.post('/workloads/validate', validateWorkloads);
router.post('/cost/analyze', analyzeCost);

router.post('/reports', leadAndReportLimiter, createReport);
router.get('/reports/public/:publicId', getPublicReport);

router.post('/leads', leadAndReportLimiter, createLead);
router.post('/price-alerts', leadAndReportLimiter, createPriceAlert);

export default router;
