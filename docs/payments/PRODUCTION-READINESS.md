# Relok8 Pay production-readiness gate

**Current verdict:** NOT READY FOR PRODUCTION PAYMENTS

**Date:** 2 December 2026

## Why production remains disabled

- No Stripe adapter or signed Stripe webhook exists.
- No canonical financial schema, obligation engine, ledger, settlement, or reconciliation exists.
- Property V2 is not yet the production write path.
- Required user agreements and billing policies are missing.
- Stripe eligibility for the intended private-landlord population is unresolved.
- The dependency audit currently reports a high-severity `ws` advisory through Convex and Google GenAI paths.
- Legal, tax, consumer-protection, privacy, accounting, provider, security, and operations approval has not been recorded.

## Required gates

### Engineering

- [ ] R8-PAY-01 through R8-PAY-16 completed with atomic reviewable commits.
- [ ] Property V2 migration, cutover, reconciliation, and rollback proven.
- [ ] Deterministic money fixtures and edge cases pass.
- [ ] Mock state machines cover success, failure, cancellation, expiry, delay, duplicate, refund, reversal, and dispute.
- [ ] Stripe sandbox acceptance executed for Payments, Billing, and Connect.
- [ ] Webhook signatures, replay protection, idempotency, and out-of-order events tested.
- [ ] Cross-tenant, cross-landlord, forged-ID, price, currency, beneficiary, and concurrency tests pass.
- [ ] No high/critical production dependency vulnerabilities.
- [ ] Live-mode execution remains hard-disabled.

### Provider and operations

- [ ] Stripe confirms the selected Poland connected-account configuration and landlord eligibility.
- [ ] Adult-authorized provider administrator and backup administrator are assigned.
- [ ] Test and future production accounts are separated.
- [ ] Secret storage, access review, and rotation runbook is approved.
- [ ] Monitoring, reconciliation, event replay, alerting, and incident ownership are operational.
- [ ] Backup and restore is tested.
- [ ] Support and dispute response ownership is assigned.

### Legal, tax, and customer protection

- [ ] Merchant/service-provider roles are approved for each product.
- [ ] Fee disclosures and recurring-payment consent are approved in Polish and English.
- [ ] VAT, invoices, refunds, cancellation, failed collections, disputes, and complaints are approved.
- [ ] Privacy, retention, access, export, objection, and erasure rules for financial records are approved.
- [ ] Ordinary payment alternatives and treatment of existing agreements are approved.

### Security

- [ ] Independent payment-focused threat model and penetration test completed.
- [ ] Provider scope and financial permissions follow least privilege.
- [ ] Sensitive data and secrets are absent from client bundles and logs.
- [ ] AI prompt-injection tests prove Onlo cannot trigger financial mutations.
- [ ] Production release is reviewed by a person other than the implementer.

## Current environment variables

`PAYMENTS_EXECUTION_MODE` is implemented as a backend-only, fail-closed execution gate. Its safe default is `disabled`; `mock` enables synthetic records only; `stripe_test` is reserved but has no adapter. There is deliberately no live value.

There are no implemented Stripe credential variables in the repository. Any future tutorial must be written against the exact adapter that is implemented and must use sandbox credentials only. Secret values must be entered directly into the authorized backend environment, never committed or placed in `VITE_*` variables.

## Activation rule

Production cannot be enabled by changing a single environment variable. It requires a reviewed code change that removes the live-mode deny gate, proof that every checklist item is complete, and explicit release approval.
