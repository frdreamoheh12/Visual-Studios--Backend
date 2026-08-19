/**
 * Payment abstraction layer.
 *
 * Visual Studio doesn't have a real payment provider wired up yet. Every
 * checkout flow in the app calls `charge()` from here instead of touching
 * a provider SDK directly, so swapping in Stripe/Razorpay/Paddle later is
 * a one-file change — nothing in the controllers has to move.
 *
 * The current implementation supports:
 *  - "credits": Visual Studio's internal currency, charged synchronously
 *    against the user's balance (real, persisted, not a mock).
 *  - "mock_card": a stand-in for a future real-money provider. It always
 *    succeeds so the checkout UI/UX can be built and tested end-to-end
 *    now; swap the body of `chargeMockCard` for a real provider call
 *    when one is integrated.
 */

export type PaymentMethod = "credits" | "mock_card";

export interface ChargeRequest {
  method: PaymentMethod;
  amount: number;
  currency?: "credits" | "usd";
  metadata?: Record<string, unknown>;
}

export interface ChargeResult {
  success: boolean;
  providerReference: string;
  method: PaymentMethod;
  amount: number;
}

export class PaymentError extends Error {}

export async function charge(request: ChargeRequest): Promise<ChargeResult> {
  if (request.amount < 0) {
    throw new PaymentError("Charge amount cannot be negative.");
  }

  switch (request.method) {
    case "credits":
      // Credit balance is debited by the caller (it needs the user doc
      // in the same transaction), so this just confirms the charge shape.
      return {
        success: true,
        providerReference: `credits_${Date.now()}`,
        method: "credits",
        amount: request.amount,
      };
    case "mock_card":
      return chargeMockCard(request);
    default:
      throw new PaymentError(`Unsupported payment method: ${request.method}`);
  }
}

async function chargeMockCard(request: ChargeRequest): Promise<ChargeResult> {
  // TODO: replace with a real provider (Stripe PaymentIntents, Razorpay
  // Orders, etc.) once Visual Studio is ready to accept real money.
  return {
    success: true,
    providerReference: `mock_${Math.random().toString(36).slice(2, 12)}`,
    method: "mock_card",
    amount: request.amount,
  };
}
