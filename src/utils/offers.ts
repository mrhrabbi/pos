import type { Offer, Product } from '../types';

export function isOfferCurrentlyValid(offer: Offer, todayKey: string): boolean {
  if (!offer.active) return false;
  if (offer.validUntil && offer.validUntil < todayKey) return false;
  return offer.discountValue > 0;
}

export function getActiveOffersForDate(offers: Offer[], todayKey: string): Offer[] {
  return offers.filter((o) => isOfferCurrentlyValid(o, todayKey));
}

export function computeDiscountedPrice(
  basePrice: number,
  offer: Offer
): number {
  if (offer.discountType === 'percent') {
    const pct = Math.min(100, Math.max(0, offer.discountValue));
    return Math.max(0, Math.round(basePrice * (1 - pct / 100)));
  }
  return Math.max(0, Math.round(basePrice - offer.discountValue));
}

export function findBestOfferForProduct(
  product: Product,
  activeOffers: Offer[]
): { offer: Offer; discountedPrice: number } | null {
  let best: { offer: Offer; discountedPrice: number } | null = null;

  for (const offer of activeOffers) {
    const applies =
      offer.scope === 'all' ||
      (offer.scope === 'category' && offer.categoryId === product.category) ||
      (offer.scope === 'product' && offer.productId === product.id);

    if (!applies) continue;

    const discountedPrice = computeDiscountedPrice(product.price, offer);
    if (discountedPrice >= product.price) continue;

    if (!best || discountedPrice < best.discountedPrice) {
      best = { offer, discountedPrice };
    }
  }

  return best;
}
