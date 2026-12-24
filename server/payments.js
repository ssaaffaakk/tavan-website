import Stripe from 'stripe';

/**
 * The Stripe client for card donations, or null with the reason it is off.
 * Only test keys are accepted: this site is a demo and must never take real money.
 */
export function stripeFromKey(key) {
  if (!key) return { stripe: null, reason: 'STRIPE_SECRET_KEY is not set: card donations are off.' };
  if (!key.startsWith('sk_test_')) {
    return { stripe: null, reason: 'STRIPE_SECRET_KEY is not a test key (sk_test_…): card donations are off.' };
  }
  return { stripe: new Stripe(key), reason: null };
}
