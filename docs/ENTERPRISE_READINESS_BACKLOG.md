# Relok8 enterprise readiness backlog

This is the implementation status for the repository audit. It is an engineering checklist, not a legal opinion or a production certification.

## Implemented in this release

- Organization and membership tables with owner/admin/manager/agent/viewer roles.
- Organization-scoped property access for portfolio managers and viewers.
- Tenancy-level authorization for maintenance requests and property documents.
- Property ownership validation for ledger entries that reference a tenancy.
- Durable one-minute reaper for expired listing holds with audit events.
- Workflow audit events for applications, decisions, handover confirmations, publication, and advertising permission.
- Database-backed `/api/v1/health` readiness response.
- Cursor pagination for the public developer listings API.
- Encrypted webhook signing-secret storage when `WEBHOOK_ENCRYPTION_KEY` is configured.
- Outbound webhook delivery with timeout, retry, status, and dead-letter (`failed`) state.
- Honest enterprise-audit wording that distinguishes automated checks from live certification.

## Still requires deployment or business decisions

1. Configure separate Clerk/Convex/Vercel staging and production environments, then complete signed two-account journeys.
2. Set `WEBHOOK_ENCRYPTION_KEY`, provider credentials, `ADMIN_USER_IDS`, and verify rotation procedures in Convex.
3. Decide the organization invitation and ownership-transfer policy before exposing self-serve membership administration.
4. Define and approve the retention, export, anonymization, and deletion policy for messages, documents, uploads, and audit records.
5. Add a support/moderation console, incident runbooks, SLOs, alerting, backups, restore drills, and a status page.
6. Complete legal-entity, controller, terms, DPA, consumer, marketplace, DSA, tax, and payment-provider review.
7. Keep payment/escrow disabled until hosted checkout, refunds, disputes, recurring consent, reconciliation, and provider webhooks are tested.
8. Add search indexing, pagination to workspace feeds, rate limits for public/API traffic, and a data export/reporting path before paid acquisition.
9. Add SSO/SAML, SCIM, contract entitlements, portfolio analytics, audit export, and API versioning for enterprise sales.
10. Add country/jurisdiction configuration before claiming support outside Poland.

