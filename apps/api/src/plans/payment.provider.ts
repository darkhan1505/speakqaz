/** Payment integration point. Kaspi is still being researched: only a stub exists. */
export interface PaymentProvider {
  readonly name: string;
  /** Start a checkout for a plan; returns where to send the user. */
  createCheckout(userId: string, plan: 'pro', months: number): Promise<{ checkoutUrl: string | null; status: 'unavailable' | 'pending' }>;
  /** Verify a provider webhook payload; returns the user + months to credit, or null. */
  handleWebhook(payload: unknown): Promise<{ userId: string; months: number } | null>;
}

export class StubPaymentProvider implements PaymentProvider {
  readonly name = 'stub';
  async createCheckout() {
    return { checkoutUrl: null, status: 'unavailable' as const };
  }
  async handleWebhook() {
    return null;
  }
}

export const PAYMENT_PROVIDER = Symbol('PAYMENT_PROVIDER');
