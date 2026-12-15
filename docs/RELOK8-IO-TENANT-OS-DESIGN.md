# Relok8 Tenant OS (`relok8.io`) — Design & Architecture Specification

**Status:** Design specification only (no production rebuild of `src/pages/PlacePage.tsx` yet)  
**Target Domain:** `https://relok8.io` (single-origin preview under `/os` and `/place` via `src/utils/domains.ts`)  
**Scope:** Dedicated post-move-in and residential operations workspace for tenants (`Tenant OS`) anchored to persistent Property DNA (`properties`) and privacy-isolated tenancies (`tenancies`).

---

## 1. Strategic Purpose

While `relok8.online` serves search, discovery, and peer-to-peer lease handovers, `relok8.io` is the dedicated **Relok8 OS** for ongoing home operations—starting with **Tenant OS** (`My Place`) and sharing one underlying canonical property graph with **Landlord OS**.

A tenant's workspace must deliver immediate utility even when a landlord has **not yet joined** Relok8:
1. A tenant can register the apartment or room they currently live in (**tenant-first home onboarding**).
2. All personal tenancy files, bills, maintenance logs, and Onlo help remain useful in solo tenant mode.
3. At any point—such as preparing for an early move-out or requesting formal maintenance/document sync—the tenant can invite their landlord via an email-bound token (`propertyRelationships`) without losing history.

---

## 2. Desktop Application Shell

To clearly separate `relok8.io` from the open marketplace (`relok8.online`), desktop Tenant OS uses a calm **workspace sidebar shell** rather than a consumer search bar header:

- **Left Navigation Rail (`248px` fixed on `>=1024px`, collapsible to icons or top drawer on tablet):**
  1. **Brand & Environment Header:** Official Relok8 mark (`/relok8-mark.svg`), `"Tenant OS"` context badge, and clean return link to `relok8.online` (Marketplace) and `relok8.tech` (Company).
  2. **Property Switcher (`combobox` / selector):** Displays the tenant's active Property DNA record (`properties.publicRef`, address, city, room/unit type) and lets renters with past/upcoming tenancies switch homes cleanly or trigger `+ Register a home`.
  3. **Primary Workspace Sections:**
     - **Overview** (`My Place` home snapshot)
     - **Property DNA** (unit profile, specs, utilities/czynsz breakdown, amenities, inventory snapshot)
     - **Tenancy & Lease** (start/end dates, rent/deposit terms, handover status, cesja readiness)
     - **Payments & Bills** (`paymentLedgerEntries` schedule, upcoming rent/bills, manual receipt logging—explicitly stating if automated Relok8 Pay rails are not yet enabled)
     - **Documents** (`propertyDocuments` scoped strictly to the tenant's `tenancyId` or `visibility`)
     - **Maintenance & Issues** (`maintenanceRequests` log, priority, photos, timestamps, status)
     - **Messages & Landlord** (participant threads + landlord invite status)
     - **Move-Out & Handover** (one-click readiness checklist + path to publish takeover listing on `relok8.online` only when permissioned)
  4. **Bottom Utility Slot:** Onlo contextual workspace drawer trigger + Account settings + EN/PL language switch.

---

## 3. Core Dashboard Layout (`Overview` / `My Place`)

Designed as a structured, scannable 8-module workspace using Relok8's official light surfaces (`#FAFAFB` canvas, `#FFFFFF` cards, `#E6E8EC` borders, `#4F46E5` primary actions, `#111827` Midnight Navy headings, `tabular-nums` for all rent/deposit/date figures):

1. **Property Identity Header Bar:** Property title & district, canonical Property ID (`publicRef`), occupancy badge (`Active tenancy` / `Handover in progress` / `Former tenancy`), and landlord connection status (`Tenant-managed` vs `Landlord connected`).
2. **Next Milestone / Action Strip:** Single clear priority action (e.g., *Invite landlord to connect*, *Upload move-in meter readings*, or *Prepare early handover notice*).
3. **Tenancy Terms & Timeline Card:** Move-in date, lease end date, remaining duration, monthly base rent + administrative *czynsz* + bills mode, and deposit summary.
4. **Payments & Scheduled Ledger Preview (`Relok8 Pay` foundation):** Next scheduled entry from `paymentLedgerEntries`, recorded vs settled status, and explicit status label when live online checkout is not yet active (`awaiting_provider` / manual tracking).
5. **Maintenance & Issue Queue:** Active `maintenanceRequests` count by status (`open`, `scheduled`, `in_progress`, `resolved`) plus `+ Report issue` primary trigger.
6. **Private Document Vault:** Quick access to active lease copy, `handover_protocol`, meter readings, and receipts with explicit visibility indicators (`Tenant only` vs `Shared with tenancy`).
7. **Onlo Home Assistant Card:** Scoped assistant aware of the tenant's active tenancy facts, Polish housing context (*meldunek*, notice periods, *cesja* workflow), without inventing legal guarantees.
8. **Transition & Marketplace Bridge:** Controlled action to start an early exit / replacement search (`List on relok8.online`), tracking landlord advertising permission and candidate handover readiness.

---

## 4. Canonical Property DNA vs. Tenancy Privacy Isolation

Relok8 enforces a strict architectural boundary between **long-lived physical asset data** and **person-scoped tenancy data** across generations of renters:

| Layer | Convex Tables | Persists Across Tenancies? | Who Can See It? |
| :--- | :--- | :--- | :--- |
| **Canonical Property DNA** | `properties`, `legacyEntityMappings` | **Yes** — Permanent address fingerprint (`addressFingerprint`), building/apartment/room specs, `areaM2`, floor, utility structure, structural maintenance history. | Active verified stakeholders (`propertyRelationships`) with `view_property` for that period. |
| **Tenancy Instance** | `tenancies`, `tenancyParties` | **No** — Time-bounded contract window (`startDate`..`endDate`), `rentMinor`, `depositMinor`, party roles (`tenant`, `landlord`, `sponsor`). | Only `tenancyParties` of that specific tenancy + authorized landlord/manager. |
| **Private Tenant Records** | `propertyDocuments`, `paymentLedgerEntries` | **Strict isolation** — Leases, ID/PESEL files, receipts, and payment schedules belong strictly to `(tenancyId, visibility)`. | **Zero leakage:** Future tenants NEVER see a previous tenant's documents, deposit disputes, rent history, or private chats. |
| **Maintenance Records** | `maintenanceRequests` | **Split model** — Structural asset repair history remains on the property log; reporter identity and private chat threads stay tenancy-scoped. | Reporter, assigned manager, and property landlord for that relationship window. |
| **Audit Trail** | `auditEvents` | **Append-only** — Records permission grants, revocations, approvals, and state transitions. | System governance & authorized compliance views. |

---

## 5. Tenant-First Home Registration & Permissioned Landlord Invitation

A tenant should not have to wait for their landlord to adopt software before organizing their home:

1. **Step 1 — Address & Unit Capture (Tenant Solo Onboarding):**
   - Tenant enters country (`PL`), city, street address, apartment/room identifier, `areaM2`, floor, and lease dates.
   - Backend computes normalized `addressFingerprint` against `properties`.
   - If a canonical property does not exist, a new `properties` record is created (`verificationStatus: 'unverified'`) along with a `tenancies` record and an active `propertyRelationships` entry (`relationshipType: 'tenant'`, `authorizationSource: 'tenancy'`).
   - If a canonical `properties` match already exists, the tenant creates a scoped tenancy request without gaining access to any prior tenant's `tenancyId`, documents, or messages.
2. **Step 2 — Immediate Personal Utility:**
   - Tenant can immediately track rent due dates, store move-in photos/inventory privately (`visibility: 'tenant_only'`), log maintenance requests, and consult Onlo.
3. **Step 3 — Permissioned Landlord Invitation:**
   - When ready, tenant generates an email-bound invitation (`authorizationSource: 'invitation'`).
   - Accepting the invite links the landlord's authenticated account to the canonical `properties` record with explicit role permissions (`manage_listing`, `decide_applications`, `manage_handover`, `manage_relationships`).
   - Public marketplace publishing on `relok8.online` explicitly distinguishes between unverified tenant-initiated posts (`landlordEmailPending`) and landlord-approved availability.

---

## 6. Mobile Layout (`320px` – `430px` Viewports)

- **Compact Top Bar (`56px`):** Active Property switcher pill (truncates gracefully to street + unit), notification bell, and Onlo button.
- **Horizontally Scrollable Tab Strip / Bottom Action Dock:** Maximum 4 top-level operational tabs (`Overview`, `Tasks & Bills`, `Docs & Chat`, `Move-Out`) with minimum `44px x 44px` tap targets (`min-h-11`).
- **Single-Column Stacked Cards:** Zero horizontal scroll (`scrollWidth <= innerWidth`), numeric alignment via `tnum`, sticky primary CTA only when inside an explicit creation drawer (never covering content).

---

## 7. Mapping to Existing Convex V2 Schema (`convex/schema.ts`)

| Design Module | Existing Convex Tables Used | Notes / Readiness |
| :--- | :--- | :--- |
| Canonical unit record | `properties`, `legacyEntityMappings` | Exists in `convex/schema.ts`; write/sync helpers in `convex/lib/propertyWrite.ts`. |
| Ownership & access graph | `propertyRelationships`, `auditEvents` | Granular permission enums already modeled (`view_property`, `manage_listing`, `decide_applications`, `manage_handover`, etc.). |
| Lease lifecycle | `tenancies`, `tenancyParties` | Scopes financial & party records per contract term. |
| Marketplace connection | `propertyListings`, `leases` | Dual-mode bridge keeping `relok8.online` listings synchronized with property status. |
| Tenant file vault | `propertyDocuments` | Supports `visibility: 'landlord_only' \| 'tenant_only' \| 'tenancy_parties'`. |
| Home issues | `maintenanceRequests` | Categories, priorities, statuses, and tenancy attribution modeled. |
| Relok8 Pay ledger | `paymentLedgerEntries` | Schema defines double-entry states (`scheduled`, `awaiting_provider`, `recorded`, `settled`, `void`); live PSP settlement pending integration. |
| Contextual AI | `onloSessions`, `onloSessionMessages`, `onloRuns` | Persists grounded Q&A and citations. |

---

## 8. Phased Implementation Plan (Future Execution)

1. **Phase A (Schema & Query Hardening):** Verify row-level enforcement on `propertyDocuments` and `paymentLedgerEntries` by `tenancyId` + active `propertyRelationships` window.
2. **Phase B (Tenant-First Onboarding Flow):** Enable direct home registration inside `PlacePage.tsx` without requiring a marketplace listing first.
3. **Phase C (Sidebar Workspace Shell):** Roll out the `relok8.io` desktop rail + mobile 4-tab workspace shell on `/os` and `/place` while preserving seamless deep links back to `relok8.online`.
4. **Phase D (Landlord Sync & Ledger Activation):** Connect PSP settlement (`Relok8 Pay`) and landlord-approved document/maintenance workflows across shared Property DNA.
