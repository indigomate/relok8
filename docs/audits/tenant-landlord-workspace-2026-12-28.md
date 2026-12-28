# Tenant and landlord workspace audit — 2026-12-28

## Scope and findings

Audited My Place, landlord entry, Relok8 OS, Messages, notifications, and the Convex property and tenancy queries. The tenant page linked directly to the landlord gateway when an account had landlord discovery access. The OS and Messages interfaces also accepted a landlord role selected only by URL parameters. Although property data queries checked relationships, this made role controls visible in the wrong funnel. Notification state could retain the prior role's list during a view change, and untagged legacy alerts appeared in either role's feed. Tenant property overviews included every listing attached to the property, even if another publisher owned one.

## Role contract

| Surface | Tenant | Landlord | Verified dual-access test account |
| --- | --- | --- | --- |
| My Place | Own home and own listing | Tenant view only when also a tenant | Own tenant home; no landlord shortcut |
| Landlord entry | Explicit setup, no inherited property access | Own linked properties and entry to portfolio | Access to both entry points |
| OS | Tenant relationship, own tenancy and published/draft listing | Landlord/manager relationship, permitted portfolio | Both views; each query keeps its own relationship scope |
| Messages | Tenant conversations and home room | Landlord home room and landlord-scoped data | Separate role views |
| Notifications | Tenant alerts | Landlord alerts | Role-tagged alerts separated; ambiguous old alerts hidden |

Client navigation is only a convenience. Convex relationships, tenancy parties, and permissions remain the authority for private data and mutations. Explicit landlord setup enables creating an unverified property record but does not confer access to an existing property. New listings remain governed by the existing listing and invitation rules.

## Changes

- Removed landlord navigation from My Place and gated the OS, Messages, and notifications UI on server-derived access.
- Filtered tenant overview listings by the current publisher.
- Added explicit landlord workspace enrollment and denied property registration before enrollment, except for already authorized managers and the verified dual-access test account.
- Split old notifications by known lease role and cleared notification and message lists when the role changes.
- Kept marketplace digest preferences in the tenant notification view; the landlord activity view shows property alerts without tenant search filters.
- Reworked the landlord gateway, tenant home, OS summary, and activity page with the existing navy and indigo palette, larger information hierarchy, responsive grids, and reduced-motion support.

## Design and dependencies

Reviewed shadcn/ui (MIT) and Tremor (Apache 2.0) for dashboard composition and density. OpenStatus (AGPL 3.0) was considered only as a visual reference. No code was copied and no package was added. The implementation uses existing React, Tailwind, Lucide, and Relok8 UI primitives.

## Validation

- `npm run check`: TypeScript, 398 Vitest tests, Vite production build passed.
- New regression tests cover role-specific listing projection, explicit landlord setup, property access denial after setup, and legacy notification routing.
- `npm run smoke:handover`: Chromium journey passed listing, invitations, approvals, messages, handover, private documents, repairs, rent records, and native landlord-led tenancy.
- `npm run smoke:production`: all 34 public routes passed on `relok8.online` at desktop and mobile sizes after the Vercel release.
- Reviewed 390px screenshots of landlord entry, My Place, and both OS roles. Gateway and OS metrics fit without horizontal overflow; property rows and home details stack; keyboard focus and reduced motion are preserved.

## Remaining verification

The connected environment has no authenticated production tenant and landlord test sessions. A signed-in production walkthrough with separate real accounts is still needed to verify live invitation delivery and handover interactions. The Chromium journey uses a simulated Convex database, identity, network transport, and file storage. Production data migration is unnecessary; `landlordOnboardedAt` is optional and existing authorized landlords continue through their relationships.
