# Relok8.tech domain launch

Relok8 already has the application routing and SEO model for three public surfaces:

- `relok8.online` — the housing marketplace
- `relok8.io` — the operating workspace
- `relok8.tech` — the company and platform site

The code is intentionally gated by `VITE_RELOK8_TECH_CONNECTED`. Until the new
domain has working DNS and TLS, links from the marketplace fall back to
`/company` so the corporate pages remain reachable without sending visitors to
an unconfigured hostname.

## Production handoff

1. In the hosting dashboard, attach both `relok8.tech` and `www.relok8.tech` to
   the production web service. Copy the exact DNS target shown by that service;
   do not invent a target from an old preview URL.
2. At the registrar/DNS provider, add the provider's required records for the
   apex (`@`) and `www`. If the provider only supplies a CNAME, use an
   ALIAS/ANAME or the provider's apex redirect option for `@`.
3. Wait until both hostnames resolve and the hosting dashboard reports a valid
   certificate. Confirm that `https://relok8.tech/` and
   `https://www.relok8.tech/` load the same production build.
4. Add this public environment variable to the production build and redeploy:

   ```text
   VITE_RELOK8_TECH_CONNECTED=true
   ```

   This is a build-time public flag. It is not a Convex secret and should not be
   placed in the Convex dashboard.
5. Verify the launch matrix:

   - `relok8.tech/`, `/pl`, `/vision`, `/platform`, `/property-dna`,
     `/tenant-os`, `/landlord-os`, `/onlo`, `/payments`, `/about`, and
     `/contact` render the company site.
   - `relok8.online/` remains the marketplace and `relok8.io/` remains the OS.
   - Company links from the marketplace resolve to `https://relok8.tech/...`.
   - `https://relok8.tech/robots.txt` references `sitemap-tech.xml` and does not
     claim the marketplace host.
   - The company pages report canonical URLs on `relok8.tech` and the
     marketplace pages report canonical URLs on `relok8.online`.

## Rollback

If the domain or certificate is not ready, set
`VITE_RELOK8_TECH_CONNECTED=false` and redeploy. The corporate pages remain
available under `/company` while the marketplace continues to work normally.
