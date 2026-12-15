---
name: Spatie Laravel Multitenancy — Product UI
description: Operate-mode product console (landlord, admin, tenant, billing, settings, auth) built on one shared component system: control-room clarity, flat tonal surfaces, one reserved attention accent and tokenized semantic states.
colors:
  ink: "oklch(0.145 0 0)"
  paper: "oklch(1 0 0)"
  primary-ink: "oklch(0.205 0 0)"
  primary-paper: "oklch(0.985 0 0)"
  muted-surface: "oklch(0.97 0 0)"
  muted-ink: "oklch(0.556 0 0)"
  border-line: "oklch(0.922 0 0)"
  focus-ring: "oklch(0.55 0 0)"
  attention-amber: "oklch(0.828 0.189 84.429)"
  attention-surface: "oklch(0.987 0.022 95.277)"
  attention-ink: "oklch(0.555 0.163 48.998)"
  attention-border: "oklch(0.879 0.169 91.605)"
  success: "oklch(0.52 0.13 150)"
  success-surface: "oklch(0.962 0.044 156.743)"
  success-border: "oklch(0.871 0.12 154)"
  info: "oklch(0.5 0.15 250)"
  info-surface: "oklch(0.97 0.014 254.604)"
  info-border: "oklch(0.882 0.059 254.128)"
  alert-red: "oklch(0.577 0.245 27.325)"
  alert-surface: "oklch(0.971 0.013 17.38)"
  alert-border: "oklch(0.885 0.062 18.334)"
  overlay: "oklch(0 0 0 / 0.8)"
  sidebar-paper: "oklch(0.985 0 0)"
  paper-dark: "oklch(0.145 0 0)"
  ink-dark: "oklch(0.985 0 0)"
  border-dark: "oklch(0.269 0 0)"
  focus-ring-dark: "oklch(0.65 0 0)"
  sidebar-dark: "oklch(0.205 0 0)"
typography:
  headline:
    fontFamily: "Instrument Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 700
    lineHeight: 1.2
  title:
    fontFamily: "Instrument Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.25
  body:
    fontFamily: "Instrument Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Instrument Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 600
    lineHeight: 1.4
    letterSpacing: "0.05em"
rounded:
  lg: "0.625rem"
  md: "0.5rem"
  sm: "0.375rem"
  full: "9999px"
spacing:
  xs: "0.25rem"
  sm: "0.5rem"
  md: "1rem"
  lg: "1.5rem"
components:
  button-primary:
    backgroundColor: "{colors.primary-ink}"
    textColor: "{colors.primary-paper}"
    rounded: "{rounded.md}"
    padding: "0.5rem 1rem"
  button-destructive:
    backgroundColor: "{colors.alert-red}"
    textColor: "{colors.paper}"
    rounded: "{rounded.md}"
    padding: "0.5rem 1rem"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0.5rem 1rem"
  input:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "0.25rem 0.75rem"
  card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
  badge-attention:
    backgroundColor: "#fffbeb"
    textColor: "#b45309"
    rounded: "{rounded.full}"
    padding: "0.125rem 0.5rem"
  nav-item:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
    padding: "0.375rem 0.5rem"
---

# Design System: Spatie Laravel Multitenancy — Product UI

## Overview

**Creative North Star: "La sala de control"**

This design system covers the whole product console — the landlord operator surface (tenants, payments, devices, reconciliation), admin, tenant, billing, settings and auth. The landlord panel remains the most controlled expression, but every screen shares the same primitives, spacing rhythm, state languages and flat surface treatment: familiar patterns, instant scannability, and zero decorative friction between the user and the next task.

The visual system is restrained by doctrine: a monochrome neutral base, one sans family, flat tonal layering, tokenized semantic success/info states, and a single reserved accent — attention amber — that only appears when something needs attention. Brand lives in precise details (the queued "Necesita atención" section, grouped navigation, live count badges), never in ornament. Display text on the landlord side is Spanish; enum values, routes, and keys underneath stay unchanged, and only display text is localized. Shared components keep copy as props so each surface keeps its language. This file's frontmatter is normative; `.impeccable/design.json` is a derived sidecar regenerated from this file via `impeccable document`, never edited independently.

**Key Characteristics:**

- Monochrome `oklch` neutrals with an amber reserved exclusively for attention states
- One type family (Instrument Sans) on a fixed rem scale; no display pairing
- Flat tonal surfaces separated by hairline borders, not shadows
- Single-source navigation (`admin-nav`) and status label maps — no duplicated vocabularies
- Spanish display copy everywhere on the landlord side; values never translated

## Colors

A near-black ink on white paper, dark mode inverted with the same discipline. Color is rationed: neutrals carry the interface, red means destructive/error, amber means "needs attention now", and chart hues appear only inside data visualization.

### Primary

- **Ink Black** (oklch(0.205 0 0)): primary buttons and the strongest neutral actions. The interface's "ink" — used sparingly so filled buttons read as the one obvious action.
- **Paper White** (oklch(1 0 0)): page background and card surfaces in light mode.

### Secondary

- **Attention Amber** (oklch(0.828 0.189 84.429)): the identity accent, derived from the chart palette's amber step. Reserved for attention: pending-payment queues, unread-alert badges, zero-recipient warnings. Never use it for primary actions or decoration.

### Neutral

- **Text Ink** (oklch(0.145 0 0)): primary text on light surfaces.
- **Muted Surface** (oklch(0.97 0 0)): secondary surfaces, hover fills, subtle differentiation from page paper.
- **Muted Ink** (oklch(0.556 0 0)): secondary text, captions, placeholders, table metadata.
- **Border Line** (oklch(0.922 0 0)): hairline borders on cards, inputs, dividers.
- **Sidebar Paper** (oklch(0.985 0 0)): the navigation rail sits one tonal step below the content paper so the chrome reads as a second layer.
- **Focus Ring** (oklch(0.55 0 0)): keyboard focus outline, solid (never at reduced opacity), at least 3:1 against its surface in both modes.
- **Alert Red** (oklch(0.577 0.245 27.325)): destructive actions and error text only; surfaces use `--destructive-surface`/`--destructive-border`.
- **Success / Info** (oklch(0.52 0.13 150) / oklch(0.5 0.15 250)): tokenized semantic positive/informational states (green/blue desaturated) paired with surface/border tokens and dark-mode equivalents. Never introduce raw Tailwind hues (`text-green-*`, `bg-blue-*`, `text-amber-*`); use `StatusBadge`, `Badge`, `Alert` or the semantic tokens.
- **Attention surfaces** (`--attention-surface` / `--attention-border` / `--attention-foreground`): amber tinted containers for warnings and unread/attention counts, with dark-mode parity.
- **Overlay** (oklch(0 0 0 / 0.8)): modal and drawer scrim token.
- **Dark set** (paper-dark, ink-dark, border-dark, focus-ring-dark, sidebar-dark): the same roles inverted for dark mode; the focus ring lightens to stay visible on dark surfaces.

### Named Rules

**The Amber Means Attention Rule.** Amber appears only where the operator must act or look now (queues, unread badges, warnings). If everything is amber, nothing is — this rarity is the identity.

**The One Voice Rule.** Status is spoken with text labels backed by one shared map per domain (subscription and order labels in `lib/subscription-utils`); color is never the only carrier of meaning.

## Typography

**Display Font:** Instrument Sans (with ui-sans-serif fallback)
**Body Font:** Instrument Sans (with ui-sans-serif fallback)
**Label/Mono Font:** ui-monospace stack for codes, slugs, amounts contexts, and raw identifiers

**Character:** One well-tuned sans carries headings, buttons, labels, body, and data. The scale is fixed in rem with a tight ratio — product UI is viewed at consistent DPI, so fluid clamp headings do not belong here.

### Hierarchy

- **Headline** (700, 1.5rem, 1.2): page titles only — one per page.
- **Title** (600, 1rem, 1.25): card titles, section heads.
- **Body** (400, 0.875rem, 1.5): table cells, descriptions, form text. Prose measures stay near 65–75ch; dense table data may run wider.
- **Label** (600, 0.75rem, uppercase, 0.05em tracking): eyebrows such as "Necesita atención" and uppercase micro-labels. Form labels are 0.875rem medium sentence case.

### Named Rules

**The One Family Rule.** Instrument Sans everywhere; mono only where the content itself is a code, slug, or identifier. No display fonts in labels, buttons, or data.

## Layout

A fixed sidebar (token `--sidebar-width` in the sidebar primitive) plus a fluid content column. Landlord pages use one of two shells already in the codebase: padded pages (`p-6`, 24px) for list/detail surfaces and inset panels (`p-4`, 16px) for dense operational pages (reconciliation, alerts, devices) — new pages should pick the padded shell unless density demands the inset one. Content rhythm is 24px between sections, 16px inside cards, 8px between inline elements. The sidebar collapses to an off-canvas sheet on small screens; wide tables scroll horizontally inside their card rather than squeezing columns. Responsive behavior is structural (collapse, wrap, card layouts), never fluid typography.

## Elevation & Depth

**The Flat-By-Default Rule.** Depth comes from tonal layering and hairline borders, not shadows. Surfaces rest flat; the only shadows in the system are the primitives' micro-shadows on inputs/buttons (`shadow-xs`) and overlay shadows for dialogs, dropdowns, and toasts. No ambient glows, no lifted cards at rest.

## Shapes

Soft, consistent corners derived from one base radius: cards use the large radius (0.625rem), buttons/inputs/menus the medium (0.5rem), small chips the small (0.375rem), and badges/pills are fully round. Borders are 1px hairlines in the border token; clipping is minimal and reserved for media.

## Components

Contained and precise: familiar Operate components with every state present (default, hover, focus-visible, active, disabled, loading, error). Consistency across screens is the brand.

### Buttons

- **Shape:** medium radius (0.5rem), height 36px (`h-9`) for default and compact `sm` (narrower horizontal padding), 40px large; icon buttons are 36px (`size-9`). No ad-hoc `h-7`/`h-8`/`h-10` overrides on call sites.
- **Primary:** ink background, paper text; the single filled action per view.
- **States:** hover, pressed (`active`), focus-visible solid 3px ring in the focus token at full opacity, disabled 50%, loading with spinner + `aria-busy` (never text-only swaps). Destructive buttons use the red fill with a neutral focus ring and tokenized on-color.
- **Secondary / Ghost / Tertiary:** outline (transparent with border) for the standard secondary action and dialog cancel; ghost for row-level icon actions, always with an accessible name.

### Cards / Containers

- **Corner Style:** large radius (0.625rem).
- **Background:** card surface token; page shells may sit directly on the background without a card.
- **Shadow Strategy:** flat at rest per the Flat-By-Default Rule.
- **Border:** 1px border token.
- **Variants:** `default` (24px rhythm), `dense` (16px), `flush` for tables/lists with edge-to-edge dividers, and `stat` for KPI cards. Header divider is optional; KPI/filter headers omit it.
- **Internal Padding:** 24px header/content rhythm (16px on dense operational cards).

### Shared Structural Components

- `PageShell`/`PageHeader`: one page container rhythm (`p-6` padded, `p-4` dense) and one `h1` with description, meta badges and right-aligned actions.
- `SectionCard`, `TableCard`, `EntityGrid`/`EntityCard`: consistent card/table shells; tables always scroll horizontally inside their card and share header/cell/hover/empty tokens. Entity lists (tenants, plans, resources, subscriptions, orders, users, roles, alerts, notifications) render as independent cards in a responsive grid (gap-4), each with header/body/footer separation — never flattened into a single `divide-y` block.
- `EmptyState`, `RowActions`/`IconActionButton`, `Pagination`/`ServerPagination`: unified empty states, 36px row targets with mandatory accessible labels, and one pagination implementation.
- `Field`, `SubmitButton`, `FormActions`, `FormPage`: field label + control + hint/error with `aria-invalid`/`aria-describedby` wiring; consistent form pages with cancel/submit in the header.
- `ConfirmDialog`: standard confirmation header/footer, outline cancel, destructive/confirm action with loading, and close-on-success semantics. Trigger elements keep their own `data-testid`.
- `StatusBadge`: tones `error | attention | success | info | neutral | muted` mapped to shared Badge variants; labels come from per-domain maps in `lib/status-labels.ts`.
- `PollingIndicator`: static refresh icon with `aria-live` status copy (no perpetual spinner).

### Inputs / Fields

- **Style:** transparent background, 1px input border, medium radius, 36px height, 12px horizontal padding.
- **Focus:** border shifts to the ring token with a solid 3px ring (≥3:1 in light and dark); selection uses primary.
- **Error / Disabled:** invalid state gets the destructive border and ring; disabled is 50% opacity with pointer events off. Error text always accompanies color.

### Navigation

Grouped sidebar (Servicios, Facturación, Pago móvil, Sistema) driven by the single `admin-nav` source shared with the Panel destination grid — one taxonomy, defined once. The active item is filled with the accent/muted surface; count badges appear only where a live counter already exists (payments, alerts). Mobile collapses to a sheet; every destination is also reachable from the Panel grid.

### Status Badges and Labels

Pill badges pair a semantic variant with an always-present text label from the shared maps (`SUBSCRIPTION_STATUS_LABELS`, `ORDER_STATUS_LABELS`). Attention counts use the amber badge treatment; errors use destructive. Glyph-as-label badges (bare "5n", "5⚠") are banned — numbers plus words only.

### Attention Queue (signature)

The Panel opens with "Necesita atención": payment and alert rows that link to their filtered queues, accented (destructive/amber) only while their count is above zero, and a positive "Todo está al día" line only when every counter is truly zero (pending, new, and unread). This is the product's signature surface: the queue, not a directory of links.

### Toasts (flash feedback)

One contract: the middleware derives `flash.toasts[]` (error, warning, success — all present messages, landlord-only, each with a per-response id) and the layout listener fires Sonner toasts deduped by id. Identical repeat actions toast again; unchanged props never re-fire. No per-page hand-rolled banners on the landlord side.

## Do's and Don'ts

### Do:

- **Do** reserve amber for attention states only (queues, unread badges, zero-recipient warnings).
- **Do** keep surfaces flat with hairline borders; let tonal layering separate chrome from content.
- **Do** use the solid 3px focus ring at full opacity, ≥3:1 in both modes.
- **Do** localize display text via the shared label maps; keys and enum values never change.
- **Do** give every icon-only control an accessible name in the page's language.
- **Do** derive navigation and status vocabularies from their single sources (`admin-nav`, `lib/subscription-utils`).

### Don't:

- **Don't** introduce decorative hues, gradients, or a second accent competing with amber.
- **Don't** use display fonts or fluid clamp sizes in product UI.
- **Don't** ship hover-only actions (the device token copy is always visible and focuseable).
- **Don't** encode meaning in glyphs alone (`5n`, `⚠` suffixes) or color alone.
- **Don't** add heavy shadows, glassmorphism, or animated page-load choreography — motion is 150–250ms and only signals state.
- **Don't** duplicate label/nav maps per page; extend the shared source.
- **Don't** use raw Tailwind color scales (`green-*`, `red-*`, `amber-*`, `blue-*`, `gray-*`) in product UI; use semantic tokens, `StatusBadge`, `Badge` or `Alert` variants.
- **Don't** create one-off button heights, card paddings, focus rings or table class strings; consume the shared primitives and structural components.
