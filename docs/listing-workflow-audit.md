# Relok8 listing workflow audit

## Baseline before the contextual agent redesign

The listing route is `/list` (and `/pl/list` for Polish). The existing page keeps the Relok8 header and a four-stage `WorkflowStepper`:

1. Location
2. Room details
3. Costs and dates
4. Photos and consent

The route is account-gated in `src/pages/ListPage.tsx`. Clerk must be loaded and signed in before the form or draft reader is mounted. A user-scoped IndexedDB record (`relok8-flow-drafts`, keyed by Clerk user id) restores and saves the draft locally. Publishing continues through the existing authenticated `onSubmitListing` / Convex `leases.create` path.

## Existing capabilities retained

- Required-field and cross-field validation through `invalidListingStep`.
- Lease date checks and lease-ended protection through `leaseTiming`.
- Monthly-cost calculation with rent, administration charges, and fixed utilities.
- Landlord phone normalization and private landlord email validation.
- The explicit “add landlord email later” path and reminder/approval boundary.
- Property DNA fields already represented by `Listing` (room type, area, furnishing, flatmates, commute, costs, dates, images, consent).
- Photo upload, camera capture, client-side compression, and privacy guidance in `PhotoUploader`.
- Review-before-publish and explicit final publish action.
- Existing listing ownership, landlord approval, marketplace sync, and authentication/authorization logic.

## Product and technical gaps addressed by this change

- The content area was a long static form with no stage-aware assistant or natural-language intake.
- There was no structured confirmation surface showing which values were extracted versus still missing.
- Onlo was available globally, but the listing workflow had no contextual prompts, suggestions, or failure fallback.
- Photo handling accepted files but did not expose a workflow-level ordering/consent summary.

## Safety and privacy decisions

- Apartment unit details remain private in the draft and are not sent to public Onlo context.
- Agent extraction is treated as a suggestion. The same validated draft state is the source of truth; manual edits always win.
- No amenities, consent, landlord approval, dates, costs, or identities are inferred without explicit user input.
- AI failures leave the manual fallback available and never block saving or publishing.
- No production deployment is performed as part of this redesign without explicit approval.

## Unresolved risks for the next milestone

- Scanned or image-only PDFs do not contain a browser-readable text layer. They are accepted by the import control, but users may need to paste the relevant text until OCR or a server-side document parser is added.
- The contextual action depends on the configured Gemini and Convex production environment. If the AI action fails, the local extractor and every manual field remain available.
- A full authenticated mobile browser pass requires the deployment's Clerk and Convex environment variables; the local workspace does not contain those secrets.

## Reference repository review

The listed repositories were inspected for interaction patterns and licensing before implementation. Relok8 already has React 19, Convex, Clerk, `motion`, and a custom design system, so no reference dependency was installed. We reuse the compatible ideas only: assistant-ui style composer states, shadcn-style restrained cards and controls, Motion-compatible transitions, and Uppy/dnd-kit style progressive upload/order affordances without adding their bundle or license surface.
