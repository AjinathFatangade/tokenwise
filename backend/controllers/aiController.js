import { aiExtractRequestSchema } from '../schemas/workloadSchemas.js';
import { extractWorkloadFromText } from '../services/aiExtractionService.js';

export async function extractWorkload(req, res) {
  const { description } = aiExtractRequestSchema.parse(req.body);
  const result = await extractWorkloadFromText(description);

  res.status(200).json({
    success: true,
    data: result,
  });
}
