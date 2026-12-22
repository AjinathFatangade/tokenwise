import { workloadsArraySchema } from '../schemas/workloadSchemas.js';

export function validateWorkloads(req, res) {
  const { workloads } = workloadsArraySchema.parse(req.body);
  res.status(200).json({
    success: true,
    message: `${workloads.length} workload(s) validated successfully.`,
    data: { workloads },
  });
}
