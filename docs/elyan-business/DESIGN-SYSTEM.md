# ELYAN Business — Design System (authoritative)

**Status:** FINAL / IMMUTABLE — owner-approved definitive visual foundation (Dec 2026 freeze).  
**Scope:** Signed-in ELYAN Business workspace only (`/professionals/*` Business chrome).  
**Out of scope:** Public marketplace, homepage, partner registration, ELYAN Control.

This document records the approved overview as the reference for all future Business modules (Overview, Requests, Planning, Customers, Projects, Quotes, Financial insights, Notifications, Business profile, Availability, Settings). Modules must feel like one enterprise product — do not invent parallel visual languages.

Canonical CSS tokens live on `body.page-eb` in `css/elyan-business.css`. Shared chrome: `js/professionals/pro-shell.js`. Overview composition: `js/professionals/business-overview.js`.

Cursor freeze: `.cursor/rules/elyan-business-overview-freeze.mdc` and `.cursor/rules/elyan-business-design-system.mdc`.

---

## Color palette

| Token | Value | Role |
|---|---|---|
| `--eb-bg` | `#111418` | Main workspace background (deep neutral charcoal) |
| `--eb-bg-elevated` | `#161a1f` | Elevated / nested dark plane |
| `--eb-surface` | `#1a1e24` | Cards and panels |
| `--eb-surface-2` | `#1f242b` | Sheets / secondary surfaces |
| `--eb-header` | `#1c2127` | Top business header |
| `--eb-sidebar` | `#1a1f18` | Desktop nav (olive-tinted charcoal) |
| `--eb-olive` | `#6c7c3b` | Brand mark / deep accent |
| `--eb-olive-soft` | `#84934c` | Active states, chart stroke, positive deltas |
| `--eb-olive-deep` | `#3f4a32` | Soft olive fills / badges |
| `--eb-text` | `#f3f4f1` | Primary text |
| `--eb-text-soft` | `rgba(243,244,241,0.70)` | Secondary labels |
| `--eb-text-faint` | `rgba(243,244,241,0.50)` | Tertiary / muted |
| `--eb-line` | `rgba(255,255,255,0.08)` | Hairline borders |
| `--eb-line-strong` | `rgba(255,255,255,0.14)` | Stronger separators |

Do not introduce blue, beige, purple, or neon casts. Stay unmistakably dark.

---

## Surface hierarchy

1. Page / app shell → `--eb-bg` (+ existing subtle architectural diagonal texture only; no new patterns).
2. Header → `--eb-header`; mobile tab bar → `#14181d`.
3. Cards / metrics / day panel → `--eb-surface` with `0 0 0 1px var(--eb-line)`.
4. Primary opportunity panel → olive-tinted radial + charcoal gradient (restrained).

Preserve separation between background, cards, header and navigation after any token tweak.

---

## Typography

- Body UI: `var(--font-body, 'Inter', sans-serif)` — clean mature sans.
- Financial display: `var(--font-display, 'Space Grotesk', sans-serif)` with `font-variant-numeric: tabular-nums`.
- Logo: ELYAN 15px / 650 / `letter-spacing: 0.12em`; BUSINESS 10px / 500 / `0.16em`.
- Keep current overview type scale (do not enlarge headings). Compact density is intentional.
- Copy: professional Dutch, consistent **u/uw**.

---

## Spacing, radius, borders

| Token | Value |
|---|---|
| `--eb-space-1` … `--eb-space-5` | `4 / 8 / 12 / 16 / 22px` |
| `--eb-radius` | `10px` |
| `--eb-radius-sm` | `8px` |

Hairline borders only. No heavy shadows, glossy glass, or oversized rounding.

---

## Financial presentation

**Hierarchy (overview):**

1. **Potentiële omzet** — primary focal panel (amount, opportunity basis, MoM badge, chart).
2. Metrics strip — Gewonnen opdrachten · Totale omzet (YTD) · Conversie.
3. Operational KPIs — Nieuwe aanvragen · Openstaande offertes · Lopende projecten.

**Definitions (do not blur):**

| Concept | Meaning |
|---|---|
| Potentiële omzet | Estimated value of eligible **open** commercial opportunities |
| Gewonnen opdrachten | Value of accepted / confirmed contracts |
| Gerealiseerde omzet | Actual recorded revenue |
| Openstaande offertes | Unresolved quotations |
| Conversie | Explicitly defined conversion metric (same formula everywhere) |
| Lopende projecten | Confirmed ongoing projects |

Potential revenue is **not** guaranteed revenue or profit. No double-counting of request + quote for the same opportunity. Exclude rejected, cancelled, expired, and already-won items from open potential. Do not invent amounts for unpriced requests. Trends/charts require real comparable history — otherwise honest unavailable state.

Illustrative figures **only** in labelled `?voorbeeld=1` demo on safe preview hosts. Never fabricate numbers on real partner accounts.

---

## Chart styling (potentiële omzet)

| Spec | Value |
|---|---|
| Type | Crisp SVG area + line |
| Stroke | `--eb-chart-stroke` ≈ `1.75px`, `vector-effect: non-scaling-stroke` |
| Fill | Very light olive gradient under the line (low opacity) |
| Endpoint | `--eb-chart-dot` ≈ `4.5px`, no halo / drop-shadow / SVG blur |
| Role | Visually secondary to the € amount |

No chart controls, axis labels, or neon glow.

---

## Navigation & interaction

- Desktop: olive-tinted sidebar; active item soft olive surface.
- Mobile: 6-tab bar — Overzicht, Aanvragen, Planning, Klanten, Projecten, Meer; active olive + top accent bar; `env(safe-area-inset-bottom)`.
- Header tools: notify (optional olive dot), square VH avatar.
- Period pill, shortcuts, appointment rows: restrained charcoal controls; olive for positive / attention only.

---

## Status indicators

- Positive delta / active: `--eb-olive-soft`.
- Flat / unavailable: `--eb-text-faint`.
- Attention banner: olive-tinted bar + olive dot.
- Demo notice: compact olive-bordered strip; demo hosts only.

---

## Module coherence

Future Business screens must reuse these tokens and chrome. Prefer extending `elyan-business.css` + `pro-shell.js` over one-off page styles. Do not redesign the approved overview to “match” a new module — match the module to this system.

Change of visual identity requires **explicit owner approval naming ELYAN Business**.
