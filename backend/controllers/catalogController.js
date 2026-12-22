import { getPublicCatalogue } from '../config/pricingCatalogue.js';

export function getCatalog(_req, res) {
  res.status(200).json({
    success: true,
    data: getPublicCatalogue(),
  });
}
