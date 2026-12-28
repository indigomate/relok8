# My Place and OS workflow audit

Audit baseline: `f56e53f`. Scope: tenant My Place, landlord entry, role-specific OS, invitation/application/handover, maintenance, document privacy, rent records and operational notifications. React, Convex and Clerk remain the existing infrastructure. No dependencies were installed.

## Findings and changes

| Finding | Resolution |
| --- | --- |
| Landlords lacked a distinct sign-in entry and were sent into tenant navigation. | Added `/landlord/sign-in` and `/landlord/sign-up`, including Polish routes, preserving invitation and safe return paths. Entry links appear in the marketplace footer and guest account menu. Clerk still provides authentication. |
| OS pages inherited marketplace navigation; landlord back buttons returned to tenant My Place. | Isolated OS navigation and preserved the selected property on return to `/landlord`. Landlord home-chat, approval-email and notification links preserve the workspace context. Message lists use the selected tenant or landlord funnel. Tenant OS continues to open through My Place. |
| Landlord entry detection only recognized legacy listings. | Active Property DNA relationships and organization membership now discover the landlord funnel. Registered native properties appear on the landlord landing page. |
| A dual-role account could receive the wrong relationship depending on insertion order. | Permission checks accept the intended workspace role; management writes explicitly require landlord permissions. Tenant and landlord tenancy-party records are kept separate for the same identity. Role-specific listing activity no longer exposes the other role's controls. |
| The requested test account needed both funnels. | The verified Clerk email `judymissi@gmail.com` exposes both entry points and a deliberate switch. A server-maintained flag supports tokens without email claims and is cleared by verified identity changes/deletion. Submitted profile roles, unverified emails and client metadata cannot enable it. This grants no property access, admin power or self-approval exception. |
| Organization agents/viewers were represented as tenants. | They remain in the landlord/portfolio funnel with their existing limited permissions. Tenancy records, documents, repairs and ledger data require `view_tenancy`. Suspended organization memberships no longer grant workspace access; deleted accounts cannot use these workspace permissions. |
| Tenant-only documents without tenancy IDs could reach later residents. | Legacy unscoped private documents remain visible only to their uploader in the tenant view. New tenant writes require the tenancy boundary. Landlord-only documents never appear in the tenant view, including on dual-role accounts. |
| Document notifications were sent to every property participant. | Recipients are checked against document visibility, tenancy parties and current relationships, including organization managers. Alerts recheck record access when read, marked read, deleted or restored, and deep-link to the correct property and tab. Older workspace alerts without a verifiable resource audience are omitted; underlying records remain intact. |
| New maintenance writes could target expired tenancy parties. | Tenant-party role, status, validity and tenancy end are checked. Archived properties and revoked relationships are rejected. Reopening a repair clears its resolved timestamp. |
| Rent records attributed rent to the landlord and accepted conflicting retry keys. | Rent/deposit records identify the current tenant as payer and the landlord as recipient. Repeated identical submissions are idempotent; conflicting amounts, properties, tenancies or dates cannot reuse the key. Due dates are validated. No money is collected. |
| The browser rejected fractional PLN amounts and displays rounded away grosz. | Amount inputs accept two decimal places. Ledger, rent, deposit and totals preserve fractional amounts. Totals exclude settled/void entries and count only PLN scheduled/uncollected records. |
| Property changes could retain another property's draft inputs. | Draft repair/document/rent fields reset on property selection. Submission guards and disabled controls prevent duplicate clicks and context changes while saving. |
| Operational UI showed proposed pricing and implementation status names. | Removed speculative fee options from the rent-entry form and replaced provider codes with clear unpaid-record labels. Payments remain unavailable. |
| Original tenant records displayed advertised takeover dates as tenancy start dates. | These dates are labeled as proposed takeover dates. No historical start dates are invented. Landlord tenancy rows include tenant names from permitted profile records. |

## Journey and permission model

- Tenant: sign in → one current home in My Place → confirm current occupancy if needed → connect the landlord through the existing verified invitation → Manage my place → own tenancy, documents, maintenance and rent records.
- Applicant: listing → conversation → request approval → landlord decision → all three parties report agreement, deposit and inspection/key handover → incoming tenancy becomes current. The departing tenant's current-property and private home-chat access is revoked.
- Landlord: dedicated sign in → Properties → accept a tenant's invitation or register a property → Manage portfolio → permitted property records. Applications remain in conversations.
- Test/legitimate dual-role identity: explicit navigation switches between tenant and landlord views. Every resource query/mutation still checks the underlying property relationship. Ordinary users cannot use a role query parameter to acquire another person's property.
- New landlord registration creates an unverified property claim, not proof of ownership and not an active tenant. Accepting an invitation binds only its named property and verified recipient.

## Validation

- `npm run check`: TypeScript, 390 unit/integration tests in 38 files, and production Vite build passed during the audit.
- `npx tsc --noEmit -p convex/tsconfig.json`: passed.
- `npm run smoke:handover`: Chromium running a production-mode frontend and the actual Convex functions against an isolated test database. Covers sign-in/signup route presentation, listing and upload, one-home constraint, verified landlord invitation, occupancy recovery, role-specific OS, repairs, private documents, fractional rent record, applications in Messages, all-party handover, outgoing-access revocation and incoming home chat.
- `node scripts/smoke-handover.mjs --late-landlord`: repeats the journey when the application is made before the landlord connects.
- Mobile assertions cover 375/390px views, EN/PL landlord entry and no horizontal page overflow. Forms use labeled controls; buttons and tabs retain the existing accessible component primitives. Screenshots were inspected. This is not a full screen-reader certification.
- Production: all 34 public-route smoke checks passed on `https://relok8.online`, including the live Clerk forms on landlord sign-in/signup, both OS entry points and mobile/Polish routes. The deployed landlord bundle includes the new sign-in and role switch.
- Authenticated journeys simulate Clerk identity and network transport; they do not send live email, alter real tenancies or charge cards. Public production checks are separate from these authenticated fixtures.

## Foundation still missing

1. **Landlord-first tenancy onboarding.** A newly registered property has no self-service tenant invitation, signed contract setup or activation flow. Existing tenant-listed handovers work, but native landlord-created properties need this separate workflow before a full landlord-first launch.
2. **Live financial operations.** Payment-provider onboarding/KYC, checkout, webhook reconciliation, refunds, disputes and payouts are not live. Rent records are bookkeeping only. Implement and validate these in the provider sandbox before enabling charges.
3. **Private document storage.** The OS currently saves notes and HTTPS document links. Its metadata permissions do not make an externally hosted URL private. Secure uploads, expiring authorized downloads and retention controls are needed for lease documents.
4. **Property claims and verification.** Registering an address does not prove ownership. A verification/review workflow, duplicate-claim resolution and managed reassignment are needed before scaling landlord onboarding.
5. **Notification preferences and delivery operations.** Operational in-app alerts are connected to real mutations; they are not autonomous AI decisions. A dedicated tenant/landlord preference surface and delivery monitoring are still needed for a comprehensive operational reminder system.
6. **Production acceptance with dedicated identities.** Repeat Clerk sign-in, actual email delivery and the complete lifecycle with separate tenant, applicant and landlord test accounts on a controlled test property. The dual-access email is useful for navigation checks but cannot replace separation-of-duties testing or bypass self-approval rules.

## Deployment

Production release is authorized by the user. Only this audit's changes are included. The unrelated pre-existing Cinetic setup and documentation changes remain untouched. Push to `main` triggers the existing Vercel release script, which deploys Convex production functions and then builds the frontend. Production status and public-route checks are recorded in the accompanying completion message after rollout.
