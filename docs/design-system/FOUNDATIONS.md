# Relok8 Design System Foundations

**Status:** Consolidated Reusable UI & Token System (Prompt 03)  
**Principle:** Preserve Relok8's official visual identity across `relok8.online`, `relok8.io`, and `relok8.tech` while centralising tokens, reusable accessible primitives, and cross-domain workspace layout shells.

## 1. Official Brand Identity Lock

All official colour, gradient, font, and logo assets live in `src/index.css`, `index.html`, and `public/relok8-*.svg` (`src/components/BrandLogo.tsx` `Relok8Logo`).

| Brand Element | Value | Purpose |
|---|---|---|
| Midnight Navy | `#111827` (`--color-brand-navy`) | Deep authoritative headers, primary headings, developer/workspace dark blocks |
| White | `#FFFFFF` (`--color-brand-white`) | Clean surface base and inverted text |
| Indigo | `#6366F1` (`--color-brand-indigo`) | Signature brand accent and loop gradient start |
| Violet | `#A78BFA` (`--color-brand-violet`) | Signature loop gradient mid-stop and subtle highlight |
| Coral | `#FF716D` (`--color-brand-coral`) | Signature warmth accent and loop gradient stop |
| Signature Loop Gradient | `linear-gradient(135deg, #6366F1, #A78BFA 55%, #FF6B5B)` | Preserved verbatim (`--loop-gradient`) and matched to SVG assets |
| Fonts | `Inter`, `Plus Jakarta Sans`, `JetBrains Mono` | UI sans, display sans (`h1`–`h3`), and tabular/API monospace (`tnum`) |

For white-text interactive controls (`Button variant="primary"`), `--color-primary` derives `#4F46E5` from the Indigo scale to achieve >= 4.5:1 WCAG 2.2 AA contrast (`6.29:1` on `#FFFFFF`).

## 2. Central Semantic Tokens (`src/index.css`)

- **Surfaces & Canvas**: `--color-bg` (`#FAFAFB`), `--color-bg-subtle` (`#F4F5F7`), `--color-surface` (`#FFFFFF`), `--color-surface-elevated` (`#FFFFFF`)
- **Typography**: `--color-text` (`#0F172A`), `--color-text-muted` (`#475569`), `--color-text-subtle` (`#5E6B7D`, ~5.38:1 on `#FFFFFF` / ~4.94:1 on `#F4F5F7`)
- **Borders**: `--color-border` (`#E2E8F0`), `--color-border-strong` (`#CBD5E1`)
- **Status**: `--color-success` (`#047857`), `--color-warning` (`#B45309`), `--color-danger` (`#B42318`), `--color-info` (`#4338CA`), each paired with `*-bg` and `*-border`
- **Spacing**: 4px grid (`--space-1` through `--space-16`)
- **Radii**: `--radius-sm` (`8px`), `--radius-control` (`12px`), `--radius-card` (`16px`), `--radius-dialog` (`20px`), `--radius-pill` (`9999px`)
- **Elevation**: `--shadow-none`, `--shadow-xs`, `--shadow-raised`, `--shadow-float`, `--shadow-overlay`
- **Containers**: `--container-narrow` (`48rem`), `--container-workspace` (`64rem`), `--container-wide` (`80rem`)
- **Breakpoints**: `320px`, `375px`, `430px`, `768px`, `1024px`, `1440px`, `1920px`
- **CSS Layer Hygiene**: Base resets live inside `@layer base { ... }` in `src/index.css` so Tailwind v4 utility classes never require `!important` overrides.

## 3. Shared Primitive Library (`src/components/ui/`)

All reusable components export cleanly from `src/components/ui/index.ts`:

- **Actions**: `Button` (`primary`, `secondary`, `tertiary`, `ghost`, `danger`, `dark`; `sm`/`md`/`lg`; `loading` + `aria-busy` + `motion-reduce:animate-none`), `IconButton` (mandatory `label`, >= 40px/44px target)
- **Surfaces & Layout**: `Surface`, `Card`, `CardHeader`, `WorkspaceLayout`, `EnvironmentSwitcher` (`relok8.online`, `relok8.io`, `relok8.tech`)
- **Indicators & Data**: `Badge` (`neutral`, `primary`, `success`, `warning`, `danger`, `dark`), `Avatar`, `Table`, `Pagination`, `Tooltip`, `Breadcrumbs`
- **Forms**: `FormField` (auto-merged `aria-describedby` and `aria-invalid`, optional `srOnlyLabel`), `Input`, `Textarea`, `Select`, `Checkbox`, `RadioGroup`, `SearchInput`
- **Disclosure & Modals**: `Tabs` + `TabPanel` (`role="tablist"`, roving `tabIndex`, `ArrowLeft`/`ArrowRight`/`Home`/`End`), `Accordion`, `Dialog` (`useDialogFocus` trap, scroll lock, `Escape` close), `ConfirmDialog`
- **Feedback States**: `EmptyState`, `LoadingState`, `StatusMessage` (`role="alert"` on errors, `role="status"` on info/success/warning)

## 4. Three-Domain Coherence Rules

1. **Public Marketplace (`relok8.online`)**: Minimal light canvas (`#FAFAFB` / `#FFFFFF`), clear search/filter hierarchy, tabular PLN figures (`tnum`).
2. **Operating System (`relok8.io` — `/os`, `/landlord`, `/approvals`, `/place`)**: Uses `WorkspaceLayout` / `Surface` / `Tabs` / `Table` / `FormField` with structured property-identity (`r8-prop-*`), tenancy, ledger, maintenance, and approval state cards.
3. **Developer Platform (`relok8.tech` — `/developers`)**: Uses `WorkspaceLayout`, Midnight Navy (`#111827`) `Surface tone="dark"` code blocks in `JetBrains Mono`, key management table, and webhook subscriptions.

## 5. Accessibility & Responsive Standards (WCAG 2.2 AA)

- Interactive touch targets: >= `44px` (`min-h-11` / `w-11 h-11`) for primary mobile controls and icon buttons.
- Normal text contrast >= `4.5:1`; avoid nested interactive elements inside clickable cards (use stretched title button overlay).
- Popup triggers announce `aria-expanded` + `aria-controls` and close on `Escape`, returning focus via `useDialogFocus`.
- Test viewports: `320px`, `375px`, `430px`, `768px`, `1024px`, `1440px`, `1920px`.
- Verification commands: `npm run check` (`tsc --noEmit && vitest run && vite build`) and `npx tsc -p convex/tsconfig.json --noEmit`.
