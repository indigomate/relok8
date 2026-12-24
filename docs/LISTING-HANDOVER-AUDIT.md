# Relok8 listing and handover audit

## Release boundary

The last successful Vercel production deployment checked was `8818994118` for `3b4965d`, the same commit as GitHub main. The public checks ran against [relok8.online](https://relok8.online). The corrections below are in the local release candidate. No production data was changed.

## What was tested

| Environment | Coverage | Result |
| --- | --- | --- |
| Public production | 31 Chromium checks including English and Polish content, mobile through desktop layouts, listing sign-up, Messages, landlord and tenant workspace access while signed out | Passed |
| Local production-mode build | Departing tenant at 390 px, applicant at 375 px and landlord at 1280 px in separate browser contexts | Passed with both invitation timings |
| Listing form | Manual and Onlo modes, keyboard selection, validation, offline recovery, photo controls, PDF and text import, private unit handling, explicit consent and draft reset | Passed |
| Automated suite | 362 tests in 36 files, including application authorization, competing applicants, cancellations, restricted access and handover | Passed |
| Compilation | Application and Convex TypeScript checks and Vite production build | Passed |

## Walkthrough

1. The tenant publishes one home with rent, deposit, dates, landlord contact details, a photo and explicit consent. Returning to the listing page offers to manage the existing home.
2. The applicant finds the home in Explore, opens the listing and applies through the conversation in Messages.
3. With the landlord already connected, the landlord follows the request link from the queued email. When the application comes first, accepting the invitation leads directly to the waiting request. Only the formal application is shared with the landlord. The enquiry stays private to its two participants.
4. The landlord approves. The three people each confirm the agreement, deposit arrangements and keys in order. All three views show completion after nine confirmations.
5. The outgoing tenant's My Place becomes empty. The incoming tenant sees the home and starts a fresh private chat. The landlord sees the incoming tenant and receives their message. Both open the correct property in Relok8 OS.

## Findings and changes

| Finding | Correction and regression coverage |
| --- | --- |
| The landlord still saw the original tenant after transfer. Private chat and alerts could follow the original author. | Resolve the active tenancy separately from the listing author. Check the recipient on send and read, clear stale drafts, isolate old messages and suppress queued alerts from the previous tenancy. Retain the original enquiry. |
| The outgoing tenant retained a property relationship. | Revoke it during transfer. Check current tenancy when loading workspaces and individual properties, including legacy records with stale permissions. No bulk rewrite is needed. |
| A landlord joining later could miss a pending request or open another property. | Route acceptance to the active request in Messages or the invited property. Create in-app notices for active requests. Exclude expired, withdrawn and self requests. |
| Approval and editing could conflict. | Prevent approvals and new enquiries while paused. Lock terms and deletion during an approved handover. Confirm the selected applicant and lease validity before completion. |
| Tenant OS requested landlord-only payment settings. | Load that query only when the selected property grants a management role. Keep checkout disabled. |
| Public responses could expose apartment numbers on older listings. | Apply address redaction on the server as well as in the form. Keep the saved address available privately. Update English and Polish listing emails. |
| Failed image loads could show another apartment. | Use a neutral placeholder and test the original upload and failed image paths. |
| Existing checks could stall on background traffic or miss consent. | Wait for rendered content and test the consent gate. Add a reusable three-browser workflow test. |

## Verification limits

No dedicated live test accounts were available. The authenticated runs built the React application with test identity and transport adapters. They exercised the real Convex handlers and schema in an isolated database. File upload transport, Clerk verification and translation calls were simulated. The runs checked queued email recipients and followed their links locally. They did not send mail, process payments, publish a live listing or contact any customer.

The handover records participants' confirmations. It does not sign a lease, verify a bank transfer or exchange keys. Private unit filtering covers recognized address formats. Free text and photos can still contain personal information.

## Repeat the checks

Run these commands from the repository root with Node dependencies and Chromium available. No additional application dependency was added.

```sh
npm run smoke:production
npm run lint
node_modules/.bin/tsc --noEmit -p convex/tsconfig.json
npm test
npm run build
npm run smoke:listing
npm run smoke:handover
npm run smoke:handover -- --late-landlord
```

After release approval, verify that Vercel and Convex deploy the same revision. Check the live sign-in, storage upload and Resend delivery with controlled accounts and inboxes before relying on those integrations. Keep customer listings and conversations out of the test.
