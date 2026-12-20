# Relok8 user-flow audit

Status: completed for the current application surface.

This audit follows the primary journeys for a guest, renter, departing tenant,
invited landlord and returning account holder. The product boundary remains the
same: Relok8 coordinates housing discovery, conversations, requests and
participant confirmations. It does not collect rent, hold escrow, execute a
lease transfer or verify legal documents.

## Journeys checked

| Journey | Entry | Critical actions | Exit / recovery |
| --- | --- | --- | --- |
| Discover a home | Explore, city pages, listing links | Search, filters, detail, save, message | Browse, sign-in continuation, listing-not-found recovery |
| Save and compare | Save button, Saved rooms, Account | Authenticate, save/remove, open detail | Saved state is server-backed; guests see a sign-in path |
| Ask about a home | Listing detail | Sign in, open composer, send message | Messages inbox or explicit empty/error state |
| Leave a lease | List / How it works | Draft, validate, upload photos, publish | Live listing, My Place management, retryable errors |
| Manage a property | My Place / dashboard | Edit, pause, invite landlord, review applications | Listing state and next actor remain visible |
| Landlord review | Invitation / approvals | Accept invitation, review, approve or decline | Expired/wrong-email states explain the next action |
| Handover | My Place | Documents → deposit → keys confirmations | Waiting state identifies the missing participant |
| Account and alerts | Account, notifications, services | Sign in, profile update, alert setup | Guests receive a direct sign-in CTA instead of silent failure |

## Gaps fixed in this pass

- Landlord permission discovery no longer replaces every route with the
  landlord workspace. Landlords can browse, open their account, messages and
  public guides; only landlord-specific routes use the landlord shell.
- Public routes no longer wait indefinitely for workspace permission data.
- Saving a listing before sign-in preserves intent and applies the save once
  Clerk and Convex authentication are ready. The user no longer has to find
  and press Save a second time.
- The Saved rooms empty state now tells guests why the list is empty and gives
  them a sign-in action as well as a browse action.
- Listing sharing uses the native share sheet where available and a clipboard
  fallback without throwing when a user dismisses the share sheet.
- Listing detail Back navigation only traverses Relok8 SPA history. A listing
  opened directly from an external link returns to Explore instead of sending
  the visitor to an unrelated previous site.
- How it works now has a visible loading/redirect state for authenticated
  visitors instead of rendering a blank page during route handoff.
- Notifications do not issue guest-only backend queries. Guests receive a
  clear sign-in state; authenticated users retain the live notification flow.
- Address-registration copy in Saved rooms is conditional and no longer claims
  that every landlord permits meldunek.
- Legacy developer/platform routes resolve to the company platform page and
  carry platform SEO metadata instead of falling through to marketplace home.
- Landlord navigation from the approval/replacement flow is locale-aware.
- The takeover request success modal offers a direct My Place handoff and uses
  an accurate dialog title.

## Release checks

- `npm run lint` passes.
- `npm test` passes (32 test files, 308 tests).
- `npm run build` passes; deployment is intentionally a separate operation from
  this audit.
- Browser verification should still use isolated guest, tenant, listing author,
  invited landlord and applicant accounts against the deployed Clerk/Convex
  environment. Local tests cannot prove production credentials, email delivery,
  image storage or real-time subscriptions.

## Known product boundaries

Payment, escrow, rent billing and legal-document execution remain intentionally
out of the current flow. Any future provider/referral feature should disclose
the provider's role, price, data sharing and that Relok8 is not the legal or
financial counterparty.
