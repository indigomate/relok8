# Relok8 beta-user audit — 31 December 2026

## What was tested

I tested the product as four beta personas:

- Signed-out visitor: discovery, listing detail, sign-in gates, help, legal, services, saved homes, and landlord entry.
- Tenant: My Place entry, workspace navigation, messages, notifications, documents, maintenance, payments, move/transfer, and return navigation.
- Landlord: dedicated sign-in/sign-up, property workspace, property records, maintenance, private documents, rent records, room chat, approvals, and handover.
- Listing owner: four-step listing creation, draft recovery, manual entry, Onlo fallback, upload failure fallback, publishing limits, and My Place handoff.

## Evidence

- 34/34 public production routes passed at mobile and desktop widths.
- Listing workflow smoke passed, including draft restoration, manual and Onlo paths, failed upload fallback, and one-listing limits.
- Handover smoke passed, including landlord approval, tenant/landlord confirmation, role-scoped workspaces, private documents, maintenance, rent records, and landlord-led tenancy.
- Company UI audit passed 40/40 layout cases and 70 interaction checks at 390px and 1440px with reduced motion.
- Saved homes passed keyboard access, confirmation/cancel, failed removal feedback, retry, and mobile-width checks.
- TypeScript, unit tests (413), and production build passed.

## Beta scorecard

| Area | Score | Notes |
| --- | ---: | --- |
| Discovery and trust | 8.5/10 | Clear direct-rental positioning, permission language, and public route states. |
| Tenant navigation | 8.5/10 | My Place is a strong gateway with consistent section destinations and mobile navigation. |
| Landlord separation | 8/10 | Dedicated routes and role-scoped data are in place; live two-account verification remains important. |
| Listing creation | 8/10 | Manual fallback, Onlo assistance, four-step progress, and draft persistence are solid. |
| Conversation and handover | 8.5/10 | Approval, confirmation, next-action guidance, and private room chat are coherent. |
| Recovery and feedback | 8.5/10 | Retryable inbox, draft-save, saved-home, and handover states now communicate failure and recovery. |
| Mobile ergonomics | 8/10 | Touch targets and bottom navigation are strong; long-form landlord workflows deserve another real-device pass. |

## Changes made in this pass

- Photo galleries on listing details are now keyboard-operable with an accessible label and focus treatment.
- “Request takeover in Messages” reports its loading state while the conversation is opening.
- Saving a home confirms the result and offers a direct “View saved” action.
- Toast action and close controls now meet the larger touch-target standard.
- Toast timers no longer allow an older notification to clear a newer one.

## Interaction patterns to keep making Relok8’s own

These are patterns adapted from strong marketplace and workflow products, expressed with Relok8’s indigo, coral, white-surface, and restrained-motion system:

1. **One obvious next action:** every workspace state should expose one primary next step (for example, “Confirm terms”, “Upload evidence”, or “Open home chat”) and keep secondary actions quiet.
2. **Optimistic but reversible saves:** save, favorite, and read actions should feel instant, show a clear result, and offer an undo or destination when the action is reversible.
3. **Context-preserving auth:** after sign-up or sign-in, return the user to the exact listing, conversation, or draft that started the action. Existing listing-save and listing-creation flows already follow this pattern.
4. **Progressive disclosure:** keep landlord records, documents, and maintenance details collapsed until requested; show status and the next action before exposing operational depth.
5. **Status that explains consequence:** use labels such as “Waiting for landlord review”, “Ready to arrange handover”, and “Could not save — Retry” instead of generic success or error text.
6. **Quiet motion:** use 150–220ms state feedback, 250–400ms page transitions, and no motion that blocks input. Respect reduced-motion preferences everywhere.

## Recommended next beta round

1. Run a live two-account test with separate Clerk tenant and landlord users, including rejected approval, stale invitation, expired listing, and network interruption.
2. Add a first-session checklist inside My Place that disappears when the home, tenancy, documents, and messages milestones are complete.
3. Add a single activity timeline that combines messages, approvals, maintenance, and handover events while preserving role visibility.
4. Test landlord workflows on a real 375px device with long addresses, long tenant names, and multiple properties.
5. Instrument task completion time and retry frequency before adding more motion or visual decoration.

The product foundation is ready for a controlled beta. The next gains should come from clearer sequencing and real-user evidence, not from adding more cards or animation.
