import { analyzeRequestSchema } from '../schemas/workloadSchemas.js';
import { analyzeWorkloads } from '../services/costEngine.js';

export function analyzeCost(req, res) {
  const { workloads, options } = analyzeRequestSchema.parse(req.body);
  const analysis = analyzeWorkloads(workloads, options);

  res.status(200).json({
    success: true,
    data: analysis,
  });
}
