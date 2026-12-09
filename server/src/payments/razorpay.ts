import crypto from 'node:crypto';
import Razorpay from 'razorpay';

export interface RazorpayConfig {
  keyId: string;
  keySecret: string;
  webhookSecret: string;
  /** True only when live/test API credentials are present in the environment. */
  enabled: boolean;
}

/**
 * Reads Razorpay credentials from environment variables. Secrets are never
 * sent to the client — only the public key id is shared with the checkout.
 */
export function getRazorpayConfig(): RazorpayConfig {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() ?? '';
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() ?? '';
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim() ?? '';
  return { keyId, keySecret, webhookSecret, enabled: Boolean(keyId && keySecret) };
}

export function isRazorpayEnabled(): boolean {
  return getRazorpayConfig().enabled;
}

let client: Razorpay | null = null;

export function getRazorpayClient(): Razorpay {
  const config = getRazorpayConfig();
  if (!config.enabled) {
    throw new Error('Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET.');
  }
  if (!client) {
    client = new Razorpay({ key_id: config.keyId, key_secret: config.keySecret });
  }
  return client;
}

export interface RazorpayOrder {
  id: string;
  amount: number;
  currency: string;
  status: string;
  receipt?: string;
}

export interface CreateOrderInput {
  /** Amount in the smallest currency unit (paise for INR). */
  amount: number;
  currency: string;
  receipt: string;
  notes?: Record<string, string>;
}

/**
 * Creates a Razorpay order server-side. The amount is always computed by the
 * backend from the database — it is never taken from the client request.
 */
export async function createRazorpayOrder(input: CreateOrderInput): Promise<RazorpayOrder> {
  const order = await getRazorpayClient().orders.create({
    amount: input.amount,
    currency: input.currency,
    receipt: input.receipt,
    notes: input.notes,
  });
  return {
    id: String(order.id),
    amount: Number(order.amount),
    currency: String(order.currency),
    status: String(order.status),
    receipt: order.receipt ? String(order.receipt) : undefined,
  };
}

export interface RazorpayPaymentEntity {
  id: string;
  order_id: string | null;
  amount: number;
  currency: string;
  status: string;
  method: string | null;
}

export async function fetchRazorpayPayment(paymentId: string): Promise<RazorpayPaymentEntity> {
  const payment = await getRazorpayClient().payments.fetch(paymentId);
  return {
    id: String(payment.id),
    order_id: payment.order_id ? String(payment.order_id) : null,
    amount: Number(payment.amount),
    currency: String(payment.currency),
    status: String(payment.status),
    method: payment.method ? String(payment.method) : null,
  };
}

/** Captures an authorised payment so funds are actually collected. */
export async function captureRazorpayPayment(
  paymentId: string,
  amount: number,
  currency: string,
): Promise<void> {
  await getRazorpayClient().payments.capture(paymentId, amount, currency);
}

function timingSafeHexEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Verifies the Razorpay checkout signature: HMAC-SHA256 of "{orderId}|{paymentId}"
 * using the secret key. This is the authoritative check that a payment is genuine.
 */
export function verifyPaymentSignature(
  orderId: string,
  paymentId: string,
  signature: string,
): boolean {
  const config = getRazorpayConfig();
  if (!config.enabled) return false;
  const expected = crypto
    .createHmac('sha256', config.keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  return timingSafeHexEqual(expected, signature);
}

/**
 * Verifies a webhook payload signature using the configured webhook secret.
 */
export function verifyWebhookSignature(rawBody: string, signature: string): boolean {
  const config = getRazorpayConfig();
  if (!config.webhookSecret || !signature) return false;
  try {
    return Razorpay.validateWebhookSignature(rawBody, signature, config.webhookSecret);
  } catch {
    return false;
  }
}
