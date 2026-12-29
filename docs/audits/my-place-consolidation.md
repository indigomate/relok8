# My Place consolidation

My Place now contains the tenant workspace. The former tenant OS page redirects into My Place while retaining the selected section and home reference. Landlord management remains a separate route with its own access check.

The dashboard opens after Clerk and Convex authenticate the same session and the backend returns the user's home. An uploaded listing, a completed handover or an accepted landlord invitation can establish that home. An application alone cannot. Visitors receive sign-in and account creation actions. Signed-in users without a home can add one or review an invitation, including its dates, rent and deposit, before accepting it.

The new layout uses the existing Relok8 navy, violet, home imagery and typography. Green and amber distinguish tenancy and maintenance information. The duplicated marketplace header and the extra Manage my place screen have been removed from the tenant journey. The mobile navigation uses a native dialog, supports Escape and returns keyboard focus to its trigger. Motion respects reduced-motion preferences.

The implementation covers the following changes.

- Home and tenancy counts use the user's actual records. Maintenance counts include open requests for the current home.
- Requests, private documents and rent records open inside My Place. Services, move and transfer, messages, account and notification destinations retain the tenant navigation and have return links.
- Maintenance and document forms show validation, progress and completion feedback. Tenant documents default to private access. Sharing remains an explicit choice.
- The listing author retains listing controls. An incoming tenant receives tenancy access without permission to edit the outgoing tenant's historical listing.
- The final handover transaction checks for an existing home from either a listing or a landlord invitation. It rejects a second home.
- Expired tenancy invitations cannot establish access. Ended or revoked tenancy membership cannot retain private workspace access through an old property relationship.
- Tenant and landlord operations remain permission-scoped in Convex. A tenant who opens a landlord dashboard link receives a return action to My Place. The existing verified test-account exception still allows discovery of both funnels without granting access to unrelated properties.

Shared maintenance, document and ledger functionality lives in WorkspaceRecords. TenantHome resolves the signed-in user's home and renders the relevant section. PlacePage handles authentication, loading, missing-home and invitation states. TenantWorkspaceShell owns navigation and the responsive layout. No package or schema changes were required.

| Check | Result |
| --- | --- |
| Root TypeScript and lint script | Passed |
| Convex TypeScript | Passed |
| Unit and integration suite | 413 tests passed across 39 files |
| Production Vite build | Passed |
| Listing browser journey | Passed |
| Standard handover browser journey | Passed |
| Late landlord approval browser journey | Passed |
| Layout checks | Home widths of 320, 390, 768, 1024 and 1440 pixels passed |
| Keyboard and motion checks | Mobile menu focus, Escape, tab arrow keys and reduced-motion behavior passed |

Browser journeys use the application with real Convex functions in an isolated test database. Clerk, email lookup and file transport use fixtures. They cover publication, the single-home limit, occupancy correction, private files, repairs, landlord approval, handover, outgoing-tenant access removal and an accepted native landlord invitation. They do not establish that production email delivery or live Clerk configuration is functioning. Desktop and mobile screenshots were inspected, but a full screen-reader audit remains outside these checks.

The Payments section continues to show rent records. No money is collected. Contract preparation and accepting a tenancy invitation do not sign a lease. Existing listing, approval and handover confirmation requirements remain in place.

This report records the implementation and local verification. The production release uses the existing Vercel build command in scripts/vercel-release.mjs, which deploys Convex and builds the frontend from main. Deployment status and production checks are verified separately after the push. Unrelated Cinetic setup and repository configuration changes have been left untouched.
