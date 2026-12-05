# Stripe payments implementation

## Approved launch architecture

Relok8 will use Stripe Checkout and Stripe Billing for its existing fee-only model:

- Tenant: PLN 49 one-time reservation confirmation after the landlord approves the application.
- Landlord: PLN 49 per active tenancy month, with billing beginning on the recorded move-in date and ending when the tenancy ends.
- Relok8 does not collect rent or deposits, route money to landlords, or provide escrow. Stripe Connect is therefore not part of this launch architecture.

## Integration boundaries

1. Checkout is created server-side only. The client receives a Stripe-hosted URL and never sends or stores card details.
2. Amount and currency come from the approved application pricing snapshot / canonical pricing constants. The browser cannot choose the amount.
3. Convex stores a payment ledger and provider identifiers. Provider webhook events, not the return URL, determine paid, failed, refunded, or subscription state.
4. Stripe webhook signatures are verified against the raw request body with a timestamp tolerance. Event IDs are deduplicated before applying state changes.
5. Every create-checkout request uses a stable idempotency key. A retry must reuse the existing pending payment rather than create a second charge.
6. Landlord recurring billing is a subscription associated with a specific tenancy. The payment method is collected with explicit recurring-payment consent, and the subscription is configured to start at move-in. Billing is stopped at tenancy end/cancellation; failed renewals must enter a recovery state rather than silently marking the tenancy paid.
7. Only server-side Convex environment variables may contain Stripe secrets. Never expose secret keys in Vite variables or client bundles.

## Production activation checklist

- Complete Stripe account verification and activate the intended PLN payment methods.
- Configure `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, and the canonical application origin in Convex.
- Register the Convex HTTP webhook URL in Stripe and subscribe to Checkout, PaymentIntent, Invoice, Subscription, Refund and Dispute events required by the implemented lifecycle.
- Review VAT/invoicing, recurring mandate language, cancellation/refund policy and consumer disclosures with qualified Polish advisers.
- Run test-mode end-to-end checks for duplicate requests/events, approval revocation, checkout cancellation, delayed payment, refund, subscription start, failed renewal and tenancy end.
- Keep production charging disabled until the tests and legal/accounting review are complete.

## Rollout

Implement in small reviewable slices on `feat/stripe-payment-system`: provider/security utilities and schema; tenant Checkout plus verified webhook; landlord subscription lifecycle; user-facing billing status/management; tests and production checklist. Do not enable live collection until all slices are complete and configured.
