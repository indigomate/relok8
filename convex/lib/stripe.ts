/** Server-only Stripe REST helper. Never import this module from client code. */
export async function stripePost<T = Record<string, unknown>>(
  path: string,
  form: URLSearchParams,
  idempotencyKey: string,
): Promise<T> {
  const secret = process.env.STRIPE_SECRET_KEY;
  if (!secret) throw new Error('Stripe is not configured');

  const response = await fetch(`https://api.stripe.com/v1/${path.replace(/^\//, '')}`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${secret}`,
      'Content-Type': 'application/x-www-form-urlencoded',
      'Idempotency-Key': idempotencyKey,
    },
    body: form.toString(),
  });

  const payload = await response.json().catch(() => null) as any;
  if (!response.ok) {
    // Do not surface provider response bodies or secret/account details to users.
    console.error('Stripe API request failed', { path, status: response.status, type: payload?.error?.type, code: payload?.error?.code });
    throw new Error('Payment provider request failed');
  }
  return payload as T;
}
