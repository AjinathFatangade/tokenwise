import { priceAlertSchema } from '../schemas/workloadSchemas.js';
import { savePriceAlert } from '../services/leadService.js';

export async function createPriceAlert(req, res) {
  const payload = priceAlertSchema.parse(req.body);
  const { alreadySubscribed } = await savePriceAlert(payload);

  res.status(alreadySubscribed ? 200 : 201).json({
    success: true,
    alreadySubscribed,
    message: alreadySubscribed
      ? 'You are already subscribed to pricing-change alerts.'
      : 'Subscribed! We will notify you when major provider pricing changes occur.',
  });
}
