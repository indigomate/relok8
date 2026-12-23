# Relok8.tech — Open-source visual system

This first visual upgrade is deliberately isolated from the marketplace and the two authenticated workspaces.

## Installed and adapted

- Motion for React `15.0.3`: `npm install --save-exact motion@15.0.3`. MIT, React 19 compatible. Docs: https://motion.dev/docs/react-installation
- Magic UI **Animated Beam**: MIT source adapted from https://github.com/magicuidesign/magicui/blob/main/apps/www/registry/magicui/animated-beam.tsx (upstream blob 7f1b7883bc529ee7594a566c4cde677e86bdb5cf). Included license: `src/components/company/ui/LICENSE.magicui.md`. The adaptation removes the shared utility requirement, changes the default repeat to finite, and guards ResizeObserver.
- Existing Relok8 photography, logo, icon and Onlo assets. No external visual CDN.

## Integration map

- `PropertyExperience.tsx`: an illustrative property record, with accessible Discover / Operate / Hand over buttons, a product-state description, and short transitions.
- `PropertyDnaFlow.tsx`: visibly separate tenancy records linked to one persistent property record; beam runs in view for a finite sequence.
- `CompanyReveal.tsx`: optional reusable one-time low-amplitude reveal; content remains rendered without motion.
- `CompanyBodyShowcase.tsx`: uses existing Onlo relay in the relevant capability card, corrects the marketplace link target, and removes nonfunctional preview buttons.
- `company-motion.css`: scoped overrides for the corporate home, using the established dark navy / violet identity.

## Next components to evaluate, not installed

- shadcn/ui (https://ui.shadcn.com/docs/installation/vite): useful for accessible accordion, dialog and navigation-menu primitives if replacing a specific existing component. Do not initialize a new theme or overwrite the shared CSS.
- Motion Primitives (https://motion-primitives.com/docs/animated-group): MIT; evaluate Animated Group for restrained section entrances after bundle measurement.
- Magic UI Bento Grid (https://magicui.design/docs/components/bento-grid): consider for the product capability overview.
- React Bits (https://reactbits.dev/): use its previews for visual research. Review its component-specific license before vendoring; avoid WebGL-heavy effects and restricted redistribution in this public repository.
- Aceternity UI (https://ui.aceternity.com/): evaluate individual free components only; confirm component licensing before use.

## Guardrails for the coding agent

Investigate the existing component and route before copying or installing any registry code. Keep the current React 19, Vite, Tailwind 4, Clerk and Convex architecture. Never reinitialize shadcn or change global tokens without a separate approved migration. Use corporate-only styles and retained assets. Keep both locales and domain navigation. Do not claim planned capabilities are live. Label conceptual screens. Do not use perpetual animations or load WebGL unless a measured use case justifies it. Respect reduced motion, browser keyboard navigation, and touch targets. Run `npm run check` and browser smoke tests at 375, 390, 768, 1024, 1440 widths; check both the marketplace and corporate routes. Review a preview deployment before merging to main.
