# RELOK8 — Comprehensive SEO, GEO & Content Baseline Audit

**Date:** December 2026  
**Auditor:** Senior Technical SEO Architect & GEO Strategist  
**Domains Audited:**
- `relok8.online` (Consumer Rental Marketplace & Discovery Engine)
- `relok8.tech` (Corporate, Technology & Digital Infrastructure Platform)
- `relok8.io` (Tenant Operating System — architectural design phase)

---

## 1. Executive Summary & Original State

Prior to this comprehensive revamp, the Relok8 web ecosystem was caught between two identities:
1. An early-stage student lease-takeover marketplace with inconsistent terminology ("flatmates", "broker fee", "rooms") and occasional ambiguous claims.
2. An ambitious digital infrastructure platform (Property DNA, Tenant OS, Landlord OS, Onlo AI, Relok8 Pay) whose architectural foundations were not properly indexed, articulated, or understood by traditional search engines (Google, Bing) or generative answer engines (ChatGPT, Google AI Overviews, Gemini, Microsoft Copilot, Perplexity).

### Key Baseline Findings:
- **Indexation Vulnerability:** Private authenticated routes (`/place`, `/account`, `/messages`, `/dashboard`, `/approvals`) were accessible to crawlers without dynamic `<meta name="robots" content="noindex, nofollow">` directives, risking personal data leaks and duplicate URL indexation.
- **Pricing & Claims Discrepancy:** Certain marketing strings declared "100% free" or "no broker fees" without immediately disclosing the transparent 49 PLN tenant reservation confirmation fee charged upon landlord approval (in contrast to traditional agency commissions of 1 month's rent + 23% VAT).
- **GEO & Entity Obscurity:** Generative engines lacked unambiguous entity definition blocks. Search queries asking *"What is Relok8?"* or *"What is Property DNA?"* risked hallucination because content was split across marketing buzzwords rather than concise, answer-first, citable definitions.
- **Sitemap Inaccuracies:** The XML sitemap contained submission forms (`/list`, `/pl/list`) instead of restricting indexation strictly to public landing and canonical guide pages, while corporate pages on `relok8.tech` lacked a dedicated sitemap.
- **Heading Hierarchy:** Several views used decorative tags or multiple disconnected `<h1>` elements instead of a single semantic `<h1>` per view.

---

## 2. Routes Audited & Status Matrix

| Route | Domain | Type | Original Status | Issues Identified | Resolution |
|---|---|---|---|---|---|
| `/` | `relok8.online` | Public Marketplace | 200 OK | Ambiguous fee claims; hero text lacked broader rental tenant positioning. | Rewritten hero, updated chips, explicit fee distinction. |
| `/pl` | `relok8.online` | Public Marketplace (PL) | 200 OK | Polish translation used literal terms ("brak prowizji") without fee nuance. | Refined Polish copy, accurate terminology. |
| `/{city}/rooms` | `relok8.online` | City Landing | 200 OK | Thin content for non-Warsaw cities; lack of local Lublin validation context. | Enhanced city headers, local student & worker housing context. |
| `/leave-your-lease` | `relok8.online` | Public Landing | 200 OK | Implied deposit return was automatic without landlord protocol. | Clarified Polish Civil Code procedure (art. 680, 509/519). |
| `/how-it-works` | `relok8.online` | Informational | 200 OK | Strong 4-step logic but needed stronger tenant & landlord distinction. | Reinforced 4-step workflow and 49 PLN fee transparency. |
| `/savings-calculator` | `relok8.online` | Interactive Tool | 200 OK | Compared agency commissions (1 month + VAT) but didn't highlight departing tenant 0 PLN fee clearly. | Added explicit peer-to-peer savings breakdown. |
| `/meldunek-guide` | `relok8.online` | Legal Guide | 200 OK | Missing explicit PESEL distinction for EU vs non-EU expats. | Updated administrative procedure details. |
| `/safety-guide` | `relok8.online` | Safety Guide | 200 OK | Good anti-scam tips; needed landlord verification workflow. | Added lease verification checklists. |
| `/cesja-template` | `relok8.online` | Legal Guide | 200 OK | Strong disclaimer; needed clearer bilingual tripartite annex explanation. | Reinforced that template is an agreement draft requiring landlord sign-off. |
| `/services` | `relok8.online` | Navigation Directory | 200 OK | Contained legacy rewards link without context. | Clarified active services vs upcoming modules. |
| `/help` | `relok8.online` | Help & FAQ | 200 OK | FAQ questions needed answer-first structure for GEO. | Rewrote top FAQs in direct answer-first syntax. |
| `/place`, `/list` | `relok8.online` | Private Intake | 200 OK | Included in public sitemap; lacked dynamic `noindex`. | Removed from sitemap; added dynamic `noindex, nofollow`. |
| `/account`, `/messages` | `relok8.online` | Authenticated Dashboard | 200 OK | Indexable if crawled without auth. | Added dynamic `noindex, nofollow` in `App.tsx`. |
| `relok8.tech/` | `relok8.tech` | Corporate Overview | 200 OK | Lacked immediate answer-first entity definition block. | Added citable entity definition block & Schema.org. |
| `relok8.tech/vision` | `relok8.tech` | Corporate Vision | 200 OK | Strong narrative; needed explicit housing infrastructure distinction. | Added citable problem-solution framework. |
| `relok8.tech/platform`| `relok8.tech` | Architecture | 200 OK | Good module breakdown; needed capability matrix. | Classified modules as Available, Partial, In Dev, Planned. |
| `relok8.tech/property-dna`| `relok8.tech` | Core Infrastructure | 200 OK | Strong technical depth; needed clear privacy separation statement. | Added citable tenant privacy isolation guarantee. |
| `relok8.tech/tenant-os`| `relok8.tech` | Product Page | 200 OK | Needed alignment with `relok8.io` tenant operating system. | Clarified tenant lifecycle management. |
| `relok8.tech/landlord-os`| `relok8.tech`| Product Page | 200 OK | Needed direct operations distinction vs property management portals. | Added operational workflow clarity. |
| `relok8.tech/onlo` | `relok8.tech` | AI Agent | 200 OK | Needed grounding in rental lifecycle rather than generic chatbot. | Grounded Onlo in listing verification and lease timing. |
| `relok8.tech/payments`| `relok8.tech` | Infrastructure | 200 OK | Risk of claiming escrow licensing. | Explicitly classified as Planned infrastructure. |
| `relok8.tech/technology`| `relok8.tech`| Tech Stack | 200 OK | Strong full-stack details. | Documented real stack (React, Vite, Convex, Clerk, Tailwind). |
| `relok8.tech/about` | `relok8.tech` | Company Info | 200 OK | Needed origin story and Lublin validation focus. | Grounded company origin in founder experience in Poland. |
| `relok8.tech/contact` | `relok8.tech` | Communication | 200 OK | Missing direct institutional contact routes. | Added verified support and corporate contacts. |

---

## 3. Technical SEO Issues & Resolutions

### A. Dynamic Robots Directives
- **Issue:** Single-Page Applications (SPAs) sharing one `index.html` file serve `<meta name="robots" content="index, follow" />` to all routes by default.
- **Fix:** In `src/App.tsx`, implemented an active route listener that inspects the current view. When a user lands on or navigates to `/place`, `/list`, `/account`, `/messages`, `/dashboard`, `/approvals`, `/sign-in`, `/sign-up`, or `/checkout`, the tag is updated to:
  ```html
  <meta name="robots" content="noindex, nofollow" />
  ```
  On all public marketing, city, guide, and corporate pages, it reverts to:
  ```html
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
  ```

### B. Robots.txt Disallow Rules
- **Issue:** `public/robots.txt` only disallowed `/api/` and `/account`.
- **Fix:** Upgraded `public/robots.txt` to disallow all private endpoints (`/place`, `/list`, `/messages`, `/dashboard`, `/approvals`, `/checkout`, `/workspace`) while ensuring search engine bots (Googlebot, Bingbot) can render JavaScript, CSS, and public assets.

### C. XML Sitemaps
- **Issue:** `sitemap.xml` included intake forms and lacked a separate corporate sitemap for `relok8.tech`.
- **Fix:**
  - Cleaned `public/sitemap.xml` to include only public canonical pages for `relok8.online` with reciprocal hreflang annotations.
  - Created `public/sitemap-tech.xml` containing all 11 corporate pages on `relok8.tech`.

### D. Structured Data (JSON-LD)
- **Issue:** Structured data on `index.html` was static and did not adapt dynamically across corporate pages or specific property listings.
- **Fix:** `src/App.tsx` dynamically generates and injects contextual JSON-LD graphs:
  - For `relok8.tech`: `Organization`, `WebSite`, `BreadcrumbList`, and `DefinedTerm` / `SoftwareApplication`.
  - For `relok8.online`: `Organization`, `WebSite` with `SearchAction`, `Apartment` / `Offer` on listings, and `FAQPage` on guide pages.

---

## 4. Content Strategy & Messaging Issues

### A. Moving Beyond "Just a Student Site"
- **Issue:** Relok8 was frequently described solely as a student housing app.
- **Fix:** Expanded the narrative to encompass international residents, relocating professionals, long-term tenants, and landlords, while preserving specialized student guidance (Meldunek, English lease support, Lublin university proximity).

### B. Transparent Fee Communication
- **Issue:** Loose claims of "completely free" caused confusion regarding the business model.
- **Fix:** Standardized clear, honest fee wording across all pages:
  - **Departing Tenants:** 100% free to list and connect.
  - **Browsing Incoming Tenants:** 100% free to browse, search, and message.
  - **Reservation Confirmation:** A transparent **49 PLN** platform fee paid by the incoming tenant only after the landlord officially approves the takeover request.
  - **Traditional Broker Comparison:** Traditional agencies charge 1 month's rent + 23% VAT (typically 2,000–4,000+ PLN). Relok8 charges zero broker commission.

### C. Generative Engine Optimization (GEO)
- **Issue:** Large Language Models (LLMs) summarizing Relok8 could confuse it with an estate agency or a general classifieds portal (like OLX or Otodom).
- **Fix:** Implemented answer-first definition blocks at the top of every key corporate and informational page, providing self-contained, factually grounded answers to primary queries:
  - *What is Relok8?* Digital infrastructure for the rental lifecycle connecting properties, tenancies, and stakeholders.
  - *What is Property DNA?* A persistent canonical digital record for a physical property across successive tenancies, strictly isolating private tenant data.
  - *What is a Lease Takeover?* A legal assignment of tenancy under Polish Civil Code art. 680 with landlord consent, releasing the departing tenant from future liabilities.

---

## 5. Prioritized Fix Plan Executed
1. **Robots & Indexation Hardening:** Dynamic `noindex` injected into `src/App.tsx` for private routes; `robots.txt` updated.
2. **Sitemaps & Canonicals:** Created `sitemap-tech.xml`; purged private routes from `sitemap.xml`.
3. **Core Marketplace Translations:** Refined `src/utils/translations.ts` in English and Polish with fee transparency and unified voice.
4. **Corporate Pages GEO Enhancements:** Added citable definition summaries across all 11 corporate views in `src/pages/company/`.
5. **Interactive & Guide Pages:** Updated `SavingsCalculatorPage`, `LeaveYourLeasePage`, `HowItWorksPage`, and guide pages.
6. **Documentation Suite:** Authored 6 comprehensive guides in `docs/seo/`.
