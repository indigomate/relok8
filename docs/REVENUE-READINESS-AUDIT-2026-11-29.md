# Relok8 revenue-readiness audit

Date: 29 November 2026  
Scope: current React, Convex, Clerk, Vercel, Resend, WhatsApp and planned payment architecture.

## Executive finding

Relok8 has a coherent paid event but cannot collect revenue yet. The product already records the important trust and workflow milestones: listing, landlord invitation, application, landlord approval and handover. It also snapshots the proposed 49 PLN tenant fee and 49 PLN monthly landlord fee when an application is approved. However, `convex/payments.ts` deliberately returns `checkoutEnabled: false`, and every charging mutation fails closed.

The shortest safe route to revenue is therefore not another marketplace feature. It is: validate willingness to pay with a small Lublin pilot, complete provider/legal onboarding, add conversion measurement, then activate provider-hosted checkout only at the existing landlord-approval milestone.

## Scorecard

| Area | Score | Evidence | Main gap |
| --- | ---: | --- | --- |
| Marketplace workflow | 8/10 | Listing, messaging, application, landlord approval and handover are connected | More completed real-world handovers are needed |
| Pricing clarity | 8/10 | Canonical `49 + 49` configuration and approval-time price snapshot | Price acceptance has not been measured |
| Payment collection | 1/10 | Quotes exist and fail closed safely | No provider-hosted checkout or live billing |
| Funnel measurement | 3/10 | Vercel page analytics and internal workflow events exist | No full acquisition-to-paid funnel or revenue dashboard |
| Trust and retention | 7/10 | Translation, Onlo, notifications, landlord invitations and reversible inbox controls | No SLA or operational support reporting |
| Billing compliance readiness | 3/10 | General terms/privacy and safe payment copy exist | VAT, invoices, refunds, cancellation and recurring consent require professional review and implementation |
| Distribution | 5/10 | City pages, email capture, saved-room alerts and WhatsApp workflows exist | No measured repeatable acquisition channel yet |

Overall product revenue readiness: **5/10**. The platform is ready for a controlled paid pilot after the payment and compliance gate, not broad automated charging today.

## Recommended revenue sequence

### 1. Validate the paid event before enabling live charging

- Recruit 5–10 Lublin landlords or property operators and 20–30 real listings.
- Use the existing landlord-approved application milestone as the offer point.
- Show the exact 49 PLN tenant fee and 49 PLN monthly landlord fee before approval.
- Record explicit acceptance, rejection and reason without taking payment.
- Target evidence: at least 10 landlord-approved applications and a documented acceptance rate for each payer.

### 2. Add a measurable conversion funnel

Track these server-backed events with user, listing, application, city and campaign identifiers:

1. Listing viewed
2. Conversation started
3. Application submitted
4. Landlord invited
5. Landlord connected
6. Application approved
7. Price accepted
8. Checkout started
9. Checkout completed
10. Move-in confirmed
11. Landlord subscription activated
12. Tenancy ended or subscription cancelled

Primary metrics: listing-to-conversation rate, conversation-to-application rate, landlord connection rate, approval rate, approval-to-paid rate, completed handovers, acquisition cost and net revenue per completed tenancy.

### 3. Complete the payment decision gate

Owner intervention is required for:

- selecting a provider that supports PLN, one-time checkout, recurring billing, invoices and signed webhooks;
- qualified Polish/EU review of VAT, invoices, refunds, cancellation rights, recurring-payment consent and consumer disclosures;
- deciding the refund/cancellation policy and who provides customer support for billing disputes;
- creating production provider accounts and adding secrets directly to the Convex environment.

Relok8 should use hosted checkout and must not collect raw card details. Rent and deposits should stay outside this platform-fee flow.

### 4. Ship the narrowest paid release

- Incoming tenant: one-time 49 PLN checkout only for the approved application.
- Landlord: recurring 49 PLN charge beginning only after confirmed move-in.
- Signed, idempotent webhooks update a payment ledger.
- Provide receipt/invoice access, cancellation, refund state, failed-renewal handling and support references.
- Stop landlord billing automatically at recorded tenancy end or cancellation.

### 5. Add secondary revenue only after the core funnel works

- Property-operator or university plans for verified inventory and workflow seats.
- Clearly disclosed partner referrals for insurance, internet, utilities, moving or FX.
- Paid listing promotion only if organic ranking remains fair and sponsored placement is clearly labeled.

Do not add these before the approval-to-paid funnel is proven; they increase operational complexity without fixing the core zero-checkout problem.

## Immediate 30-day target

- 20 live, verified listings in one city.
- 10 landlord-connected listings.
- 10 submitted applications.
- 5 landlord approvals.
- A documented willingness-to-pay result from both tenant and landlord sides.
- Provider and legal decision gate completed.
- Hosted checkout and webhook flow proven in sandbox with success, cancellation, duplicate webhook, refund and failed-renewal tests.

No production charges should be enabled until the provider, legal, tax, refund and security gates are complete.
