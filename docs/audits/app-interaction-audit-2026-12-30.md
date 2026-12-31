# Relok8 app interaction audit — 30 December 2026

## Scope and method

Reviewed route ownership and primary actions across the marketplace, listing flow, My Place, landlord gateway and OS, messages, notifications, account, services, help, legal pages, and the company site. Checked source semantics and motion rules, ran public routes in a browser at mobile, tablet, and desktop widths, and ran the company UI harness in English and Polish. The signed-in tenant and landlord workflows were reviewed in code and existing tests; this audit did not impersonate a live account or mutate production records.

The goal is useful feedback: a control should show its state, a panel change should be easy to follow, and an asynchronous action should never appear successful when it failed. Motion should be restrained and respect reduced-motion preferences.

## Findings and action

| Area | Finding | Action / priority |
| --- | --- | --- |
| My Place and tenant shell | Existing cards, tabs, disclosures, and navigation already have short, reduced-motion-aware transitions. The home card remains the visual reference. | Keep current behavior. Avoid adding another animation layer. |
| Saved homes | Image and information blocks relied on pointer clicks. Clear all only emptied local state; authenticated favorites could return from Convex. | Fixed: named keyboard-reachable controls, larger targets, confirmation, server-backed bulk removal, and an error with retry. |
| Notifications | “Mark all as read” visually marked failed requests as read. Individual failures were silent; filter changes were abrupt. | Fixed: only successful IDs update locally, errors are announced, bulk action shows progress, and filtered results have a short transition. |
| Services | Destination rows worked but had little full-row hover/focus feedback. Budget planner already updates its estimate live. | Fixed row feedback and keyboard focus. Keep calculator values immediate and avoid animated currency changes. |
| Landlord gateway | Portfolio cards relied on the Manage button for feedback. | Added card hover and focus-within feedback without making the whole card a second, ambiguous action. |
| Marketplace search and listing cards | Search, filters, photo loading, favorites, and card focus already provide state feedback. A held listing has a genuine countdown. | No blanket motion changes. Later review copy and availability states with actual data. |
| Listing creation | The four-step flow has distinct progress and draft persistence. Agent and manual paths share form state. | Next product review: test real upload/extraction failures and resuming a saved draft in a signed-in browser. Preserve the stepper. |
| Messages and handover | Threads, filters, composer busy state, Onlo tools, and conversation-linked actions are present. | Next product review: test a full tenant-to-landlord handover with two accounts, including denied actions and intermittent network errors. |
| Account and settings | Profile, locale, and notification preferences use explicit controls and save flows. | Lower priority: consolidate repeated confirmation and error wording, then test on a small phone. |
| Company site | Motion and interaction harness covers hero and menu behavior in both languages and multiple widths. | No new decoration needed; keep company motion separate from marketplace workflows. |

## Validation

- TypeScript, unit tests, and production build: passed (`npm run check`; 39 files, 413 tests).
- Public production route smoke: 34/34 passed, including signed-out tenant and landlord entry, English and Polish legal pages, services, saved homes, notifications, and listing start.
- Company UI browser audit: 40/40 layout cases and 70 interaction checks passed at 390px and 1440px with reduced motion.
- Saved homes browser check: keyboard entry, confirmation/cancel, failed removal feedback, retry, and 390px overflow passed.

## Follow-up validation needed

Use separate signed-in tenant and landlord test accounts for a live end-to-end pass: create listing, invite or connect home, converse and approve, complete handover, review notification ownership, and verify that each role sees only its own records. Production smoke checks cover public routes and access gates, not authenticated record transitions.

## Reassessment — 30 December 2026

The focused listing and handover smoke suites now pass in Chromium. They cover draft restoration, manual and Onlo listing paths, upload failure fallback, published-listing limits, role-scoped workspaces, private documents, maintenance, rent records, landlord and tenant messaging, approval, confirmation, and completed handover. The remaining live-only gap is account-level production verification with two independently signed-in Clerk users; the repository harness cannot safely impersonate those accounts.

Two recovery gaps found in the reassessment are now addressed:

- Messages expose a retry action when inbox loading fails, and human takeover reports both success and failure instead of failing silently.
- Listing draft persistence exposes a retry-save action after IndexedDB/device-storage failure rather than asking the user to keep the page open without a recovery path.

The app remains role-scoped in source and smoke coverage. No new decorative motion was added; the changes prioritize clear state transitions and recoverability.
