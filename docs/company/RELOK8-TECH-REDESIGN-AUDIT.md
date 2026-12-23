# Relok8.tech — corporate page redesign and milestone audit

Date: 2026-12-23. Baseline: main `38edcfe` (includes merged homepage redesign and subsequent marketplace link correction).
Scope: nine corporate subpages and the corporate-only header/footer. The already redesigned homepage is included in regression validation. No marketplace, authenticated OS, database, auth or billing implementation changes.

## Design contract

- Corporate pages reuse CorporatePageSystem for layout, headings, status, breadcrumb, feature grids, actions, and section rhythm.
- Editorial navy and violet hero / clean light body, consistent 3/2/1-column features, responsive type, actual existing apartment photos, and meaningful contextual product visuals; do not copy proprietary interfaces.
- Motion and previously vendored MIT Magic UI AnimatedBeam are reused; no added packages. The shared reveal respects reduced motion.
- Conceptual previews are labeled in each locale; no live data is shown or written. Tenant and landlord records remain distinct, and payment processing is expressly planned.
- The corporate header and footer use real links with modifier-click behavior and keyboard-operable disclosures. Root marketplace links preserve main's absolute relok8.online destinations. Help and OS links resolve to the proper separate domain on the corporate host.
- Contact links use existing inboxes and offer a visible clipboard-unavailable fallback; no invented forms or submitted states.

## Milestone gates and results

| Gate | Result |
| --- | --- |
| Shared system | TypeScript passed; consistent headings, controls, status and CSS scope |
| Architecture: Vision, Platform, DNA | TypeScript + targeted suite; 12/12 Chromium cases, 22 interaction checks |
| Product: Tenant OS, Landlord OS, Onlo AI, Relok8 Pay | TypeScript + targeted suite; 16/16 Chromium cases, 33 interaction checks |
| Company: About, Contact | TypeScript + targeted suite; 8/8 Chromium cases, 10 interaction checks |
| Visual review | Inspected desktop/mobile captures of all nine; fixed uneven feature grid, copy-address fallback, and dropdown link layout |
| Whole corporate site (including homepage) | 100/100 Chromium combinations: 10 pages × EN/PL × 375, 390, 768, 1024, 1440 px; 106 interaction checks; no audit failures |
| Latest main baseline rerun | 100/100 combinations, 106 interaction checks; TypeScript, 331/331 Vitest tests across 33 files, Vite production build, git diff --check all passed |

Browser checks cover one H1, header/main/footer landmarks, image availability and alt attributes, accessible label references, named links, no document horizontal overflow, demo state changes via keyboard/click, disclosure and Escape behavior, clipboard outcome handling, visible heading with normal motion, and reduced-motion rendering. The final audit captured 20 full-page English screenshots at mobile and desktop widths. The first visual review prompted a balanced six-card grid (3×2 desktop, 2 columns tablet, 1 mobile).

## Repeat the audit for every future milestone

Install repository dependencies and Playwright's browser once:

```sh
npm ci
npx playwright install chromium
```

For each block of work, audit immediately, repair any failure, then repeat:

```sh
npm run lint
npx vitest run tests/company-pages.test.ts
node scripts/audit-company-ui.mjs --milestone=architecture --widths=390,1440
node scripts/audit-company-ui.mjs --milestone=products --widths=390,1440
node scripts/audit-company-ui.mjs --milestone=company --widths=390,1440
```

Before review/merge:

```sh
npm run check
node scripts/audit-company-ui.mjs --milestone=all --screenshots=/tmp/relok8-company-audit
git diff --check
```

The audit script exits nonzero on any failed case. It creates a temporary Vite harness, bypassing production auth only in the isolated audit entry, then removes it. It supports PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH when using a locally installed Chromium. The existing CI job runs npm run check; the browser audit is an explicit separate gate. No production boot/auth behavior was changed.

## Release limitations

These are local browser and code checks, not a certification of accessibility or security. Before production promotion, review the actual preview deployment using configured Clerk/Convex settings, real corporate DNS/SSL, all redirects and metadata, Safari/Firefox, assistive-technology testing and real contact inbox delivery. Verify live product availability separately. No production deploy or merge is part of this redesign.
