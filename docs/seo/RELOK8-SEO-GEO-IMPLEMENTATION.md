# RELOK8 — Technical SEO & GEO Implementation Manual

**Scope:** Technical architecture, crawling, indexation, structured data, and Generative Engine Optimization across `relok8.online` and `relok8.tech`.  
**Implementation Date:** December 2026

---

## 1. Dynamic Indexability & Private Route Protection

### The Vulnerability:
Client-Side Rendered (CSR) SPAs using Vite share a single `index.html` entry point. In standard templates, `<meta name="robots" content="index, follow" />` is static, which risks search engines discovering, crawling, and indexing sensitive authenticated areas like tenant dashboards, active messages, or intake drafts if internal links or user-shared URLs are crawled.

### The Solution:
In `src/App.tsx`, an active route watcher executes on every route change:

```typescript
// Define private, non-indexable routes
const PRIVATE_ROUTE_TYPES = new Set([
  'workspace',
  'place',
  'account',
  'messages',
  'dashboard',
  'approvals',
  'intake',
  'list',
  'sign-in',
  'sign-up',
  'checkout',
  'reserve',
  'deposit-escrow'
]);

let robotsMeta = document.querySelector('meta[name="robots"]');
if (!robotsMeta) {
  robotsMeta = document.createElement('meta');
  robotsMeta.setAttribute('name', 'robots');
  document.head.appendChild(robotsMeta);
}

if (PRIVATE_ROUTE_TYPES.has(currentRoute.type)) {
  robotsMeta.setAttribute('content', 'noindex, nofollow');
} else {
  robotsMeta.setAttribute(
    'content',
    'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'
  );
}
```

---

## 2. Robots.txt Architecture

`public/robots.txt` is updated to explicitly disallow crawlers from accessing private dynamic endpoints while explicitly maintaining access to all JavaScript, CSS, and image assets necessary for headless browser rendering:

```txt
User-agent: *
Allow: /
Allow: /*.js$
Allow: /*.css$
Allow: /*.png$
Allow: /*.jpg$
Allow: /*.svg$
Allow: /*.webp$

# Private user dashboards and intake funnels
Disallow: /api/
Disallow: /account
Disallow: /pl/account
Disallow: /messages
Disallow: /pl/messages
Disallow: /place
Disallow: /pl/place
Disallow: /list
Disallow: /pl/list
Disallow: /dashboard
Disallow: /pl/dashboard
Disallow: /approvals
Disallow: /pl/approvals
Disallow: /checkout
Disallow: /pl/checkout
Disallow: /workspace
Disallow: /pl/workspace

# Host & XML Sitemaps
Host: https://relok8.online
Sitemap: https://relok8.online/sitemap.xml
Sitemap: https://relok8.tech/sitemap-tech.xml
```

---

## 3. Canonical URLs & Multi-Domain Architecture

### Canonical Rule:
- Each page specifies its absolute canonical URL with `https://`, matching its active domain (`relok8.online` or `relok8.tech`).
- No trailing slashes (except root `/`).
- Query parameters (`?city=...`, `?roomType=...`, `?sort=...`) do not alter the canonical URL, preventing duplicate parameter indexation.

### Domain Configuration:
Managed via `src/utils/domains.ts`:
- **Marketplace Domain:** `https://relok8.online`
- **Corporate Domain:** `https://relok8.tech`
- **Tenant OS Domain:** `https://relok8.io`

### Hreflang Tags:
For all indexable bilingual pages, three reciprocal tags are maintained:
```html
<link rel="canonical" href="https://relok8.online/how-it-works" />
<link rel="alternate" hreflang="en" href="https://relok8.online/how-it-works" />
<link rel="alternate" hreflang="pl" href="https://relok8.online/pl/how-it-works" />
<link rel="alternate" hreflang="x-default" href="https://relok8.online/how-it-works" />
```

---

## 4. Structured Data (JSON-LD) Specification

Dynamic structured data is injected into `<head>` via an active `<script id="relok8-jsonld" type="application/ld+json">` tag.

### A. Corporate Entity Graph (`relok8.tech`)
```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://relok8.tech/#organization",
      "name": "Relok8",
      "url": "https://relok8.tech",
      "logo": "https://relok8.online/relok8-logo-for-light.png",
      "description": "Digital infrastructure for the residential rental lifecycle.",
      "email": "info@relok8.online",
      "address": {
        "@type": "PostalAddress",
        "addressLocality": "Lublin",
        "addressCountry": "PL"
      }
    },
    {
      "@type": "WebSite",
      "@id": "https://relok8.tech/#website",
      "url": "https://relok8.tech",
      "name": "Relok8 Corporate & Platform",
      "publisher": { "@id": "https://relok8.tech/#organization" }
    },
    {
      "@type": "SoftwareApplication",
      "name": "Relok8 Rental Infrastructure",
      "applicationCategory": "BusinessApplication",
      "operatingSystem": "Web, Cloud",
      "offers": {
        "@type": "Offer",
        "price": "0",
        "priceCurrency": "PLN"
      }
    }
  ]
}
```

### B. Marketplace Public Listing Graph (`relok8.online/room/:id`)
```json
{
  "@context": "https://schema.org",
  "@type": "Apartment",
  "name": "Private Room near Medical University of Lublin",
  "description": "Furnished student room with bills included, fast WiFi, and landlord approved for meldunek.",
  "url": "https://relok8.online/room/k89172",
  "image": ["https://relok8.online/photos/sample1.webp"],
  "address": {
    "@type": "PostalAddress",
    "addressLocality": "Lublin",
    "addressCountry": "PL"
  },
  "offers": {
    "@type": "Offer",
    "price": "1400",
    "priceCurrency": "PLN",
    "availability": "https://schema.org/InStock",
    "validFrom": "2026-10-01"
  }
}
```

---

## 5. Generative Engine Optimization (GEO) Framework

To optimize visibility in ChatGPT, Google AI Overviews, Gemini, Microsoft Copilot, and Perplexity, Relok8 implements an **Answer-First Content Architecture**:

### Core GEO Strategies:
1. **Direct Answer Blocks:** Every key page begins with a concise, self-contained 2-3 sentence definition answering the primary query directly (*What is Relok8? What is Property DNA? How does a lease takeover work in Poland?*).
2. **Explicit Entity Nomenclature:** Relok8 entities are named consistently across all pages:
   - `Relok8` (Company & Platform)
   - `Property DNA` (Persistent property identity layer)
   - `Tenant OS` (Tenant lifecycle operating system)
   - `Landlord OS` (Direct rental operations workspace)
   - `Onlo AI` (Rental lifecycle assistant)
   - `Relok8 Pay` (Planned ledger and deposit infrastructure)
3. **High Information Density & Structured Tables:** Comparison tables (Traditional Agency vs. Relok8, Polish Civil Code provisions, City-by-city rental breakdowns) provide clean, tabular data that search engines can ingest without ambiguity.
4. **Zero AI Slop & Verifiable Facts:** No generic filler or inflated claims. Every metric, legal statute (art. 680, 509, 519 K.c.), and fee (0 PLN to list, 49 PLN confirmation fee) is verifiable and consistent.
