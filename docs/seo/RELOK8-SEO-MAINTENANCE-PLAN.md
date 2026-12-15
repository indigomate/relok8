# RELOK8 — SEO & GEO 90-Day Maintenance & Growth Plan

**Scope:** Ongoing technical monitoring, content expansion, and generative engine tracking.  
**Execution Horizon:** Q1–Q2 2027 (90-Day Roadmap)

---

## 1. 90-Day Strategic Roadmap

### Month 1 (Days 1–30): Indexation & Baseline Calibration
- **Google Search Console & Bing Webmaster Verification:**
  - Submit `https://relok8.online/sitemap.xml` and `https://relok8.tech/sitemap-tech.xml`.
  - Validate that private URLs (`/place`, `/account`, `/messages`, `/dashboard`, `/approvals`) are blocked by robots.txt and flagged with `noindex, nofollow`.
  - Verify that Lublin and major Polish city room hubs (`/{city}/rooms`) are crawled and indexed without soft 404s.
- **Answer-Engine Citation Baseline:**
  - Benchmark prompts across ChatGPT-4o, Google Gemini, and Perplexity:
    - *"What is Relok8?"*
    - *"How to transfer an apartment lease in Poland?"*
    - *"How does Property DNA work in PropTech?"*
    - *"How to get a room without broker commission in Lublin?"*
  - Record baseline citation accuracy, brand naming, and link attribution.

### Month 2 (Days 31–60): Local Hub Deepening & Guide Expansion
- **Deepen University-Specific Neighborhood Content:**
  - Add neighborhood-level guides for Lublin: *Miasteczko Akademickie*, *Śródmieście*, *LSM*, *Czechów*.
  - Add university proximity filters (Medical University of Lublin, UMCS, KUL).
  - Expand student expat survival guides: Banking in Poland without PESEL, Public Transport cards (ZTM Lublin / WTP Warszawa), Tenant insurance (*OC najemcy*).
- **Core Web Vitals & Real-User Performance Review:**
  - Audit mobile LCP (Target: < 2.0s), INP (< 200ms), and CLS (< 0.05).
  - Optimize listing card image WebP compression and lazy-loading thresholds.

### Month 3 (Days 61–90): Corporate & Platform Thought Leadership
- **Publish Technical Property DNA Specifications:**
  - Publish in-depth articles on `relok8.tech` explaining the data schema for cross-tenancy isolation and address fingerprinting.
  - Document the transition from transactional classifieds to persistent property lifecycle software.
- **Landlord Operations Outreach:**
  - Create targeted resource pages for Polish private landlords: Standard handover protocol checklist (*protokół zdawczo-odbiorczy*), Tax rules for private rental (*ryczałt 8.5%*), and avoiding non-paying tenant risks through formal lease assignments.

---

## 2. Weekly & Monthly Technical Monitoring Checklist

| Frequency | Task | Owner | Tool / Verification |
|---|---|---|---|
| **Weekly** | Crawl 404 / 500 error audit across all live routes | Tech Lead | Google Search Console Coverage report |
| **Weekly** | Verify robots.txt accessibility and sitemap freshness | SEO Architect | cURL / XML sitemap validator |
| **Bi-weekly** | Audit dynamic `noindex` status on authenticated views | Frontend Eng | Playwright crawler script |
| **Monthly** | Core Web Vitals audit (LCP, INP, CLS) on mobile | Frontend Eng | Chrome UX Report / PageSpeed Insights |
| **Monthly** | JSON-LD Structured Data Schema Validation | SEO Architect | Schema.org Rich Results Test |
| **Monthly** | Broken outbound & internal link check | Content Team | Screaming Frog / Vitest link suite |
| **Monthly** | Review keyword ranking movements on high-intent terms | Growth Lead | Ahrefs / Google Search Console |

---

## 3. GEO Measurement Framework (Generative Engine Optimization)

Unlike traditional SEO which measures solely SERP rankings and blue-link CTR, GEO measures **AI synthesis, entity recognition, and answer engine citations**.

### Key GEO Performance Indicators (GPIs):
1. **Entity Definition Accuracy:** Does an AI query asking *"What is Relok8?"* correctly define it as digital rental infrastructure and a peer-to-peer lease assignment platform, rather than a generic classifieds board or traditional broker?
2. **Attribution & Domain Referral Traffic:** Track Google AI Overviews referral traffic via GA4 / privacy-focused analytics.
3. **Statute & Fee Integrity:** Ensure AI summaries cite the correct Polish Civil Code provisions (art. 680) and fee structure (0 PLN to list, 49 PLN confirmation fee upon landlord approval) rather than asserting hallucinated costs or illegal subletting claims.
4. **Sentiment & Trust Signals:** Absence of scam associations or misleading claims in synthesized summaries.

---

## 4. Content Review & Translation Schedule

- **Quarterly Polish Content Audit:** Ensure all legal terms (*cesja*, *kaucja*, *meldunek*, *wypowiedzenie*) remain fully aligned with the latest updates to the Polish Act on the Protection of Tenants' Rights (*Ustawa o ochronie praw lokatorów*).
- **International Student Calendar Alignment:**
  - **August–October (Fall Semester Peak):** Highest volume of international student moves to Lublin, Warsaw, Kraków. Refresh room availability, university guides, and intake banners.
  - **January–February (Winter Semester Transitions):** High volume of Erasmus exchange student departures. Launch targeted campaigns around *Leave Your Lease Early* and the *Savings Calculator*.
