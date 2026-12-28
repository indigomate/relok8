# My Place and OS follow-up

This follow-up extends the tenant/landlord audit in `my-place-os-workflow.md`. React, Convex and Clerk remain the platform foundation. The company site and marketplace navigation are unchanged; OS entry still starts at My Place or Properties. No new UI dependency was added.

## Shipped behavior

- A native landlord property can invite a tenant by email with move-in/end dates, monthly rent and deposit. The email is queued as a transactional message, checked against the live invitation again before delivery, and opens My Place. The invitation expires after seven days and can be cancelled. My Place shows the exact terms and requires the tenant's deliberate acceptance. The tenant must use the invited verified Clerk email; acceptance creates one current tenancy and tenant-scoped property access. It does not sign a contract or collect money. Existing listing-based handovers still use their separate three-party flow.
- The one-home guard covers both native landlord-created tenancies and legacy listings. An expired native tenancy no longer authorizes current-property access. Tenant and landlord overview queries stay role-scoped, including for the dual-access test account.
- Property documents can be uploaded as PDF/JPEG/PNG/WebP under 10 MB. Convex stores the private file after a property-authorized upload claim. The uploader, property and role are checked again when attaching it. Downloads use a single-use token that expires in one minute; the HTTP response streams the file with no-store and nosniff headers. Only the uploader can remove a document; removal deletes the storage blob. Evidence already submitted for ownership review is retained. Old external links are marked as potentially public and new external links are no longer accepted.
- Native property records start as **unverified**. Duplicate claims for an existing active record of the same kind and address are blocked. A landlord can submit private ownership evidence for a separate admin review. Only an identity in `ADMIN_USER_IDS` can approve or reject it; the reviewer provides a note, and a competing verified claim blocks approval. Audit events record invitation, document and verification changes.
- The OS now uses a compact summary and property list, with one active workspace area. Maintenance, document and rent-record forms open on request. The mobile tenancy view displays tenant, dates, rent and deposit without horizontal scrolling. The unused landlord payment teaser and disabled bank connection control were removed. Rent records still say clearly that they do not collect funds.

## Validation

- Root TypeScript, Convex TypeScript, lint, 394 unit/integration tests across 39 files, and production Vite build passed.
- Both standard and late-landlord Chromium journeys passed against real Convex functions in an isolated test database: tenant listing, landlord connection, occupancy recovery, role-specific maintenance and private file upload, applicant approval, complete handover, outgoing tenant revocation, then a separate native landlord invitation accepted in My Place on a 390px mobile viewport. Third-party Clerk and file upload transport are fixture-backed; no live email or money is sent.
- Unit/integration boundaries: wrong verified email, outsider, second current home, private file ownership, single-use download, document removal, duplicate claim, evidence requirement, admin-only verification and revoked claimant rejection. Download filenames are sanitized before use in the attachment header.
- Tenant and landlord mobile OS screenshots were inspected for information hierarchy, readable tenancy amounts and dates, and absence of horizontal table scrolling. Keyboard focus, form labels and role-scoped backend permissions were reviewed in code; a complete assistive-technology audit still requires live accounts and devices.

## Remaining external and operational work

- Configure Stripe or another licensed provider in its sandbox, then complete onboarding/KYC, checkout, webhook reconciliation, refunds, disputes and payouts before any live charge. The current payment functions deliberately remain unavailable.
- A landlord invitation connects a home to the OS but is not a signed rental contract. Contract signing, countersignature and legal retention policy need an explicit product and legal decision.
- Admin verification APIs are ready; a staffed review console and dispute/reassignment process are still needed before broad ownership verification. `ADMIN_USER_IDS` must be configured for a reviewer identity. Duplicate detection uses the normalized address and unit string; ambiguous address formats still require human resolution.
- Retention controls now cover uploader removal of ordinary private files. A scheduled retention policy for evidence, backups and legal holds still needs a defined period.
- Production acceptance still needs controlled separate Clerk accounts for tenant, applicant and landlord, actual Resend delivery, private document HTTP streaming, and a real sandbox payment provider. The automated browser journey uses isolated identities and avoids touching production property records.
