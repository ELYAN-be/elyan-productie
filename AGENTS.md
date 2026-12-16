# ELYAN — Agent / AI development instructions

## Homepage hero freeze (permanent)

The production homepage hero (`section.hp-hero` on `/`) is **owner-frozen** as the Dec 15, 2026 dark architectural marketplace unlock: H1 `Renovatie / begint hier.` (no eyebrow), sub `Vind, vergelijk en contacteer vakbedrijven voor jouw renovatie.`, search labels `Wat wil je renoveren?` / `Gemeente of postcode`, single centered trust line `Geverifieerde vakbedrijven` (no hero category tiles / benefits card / multi-checkmark row / search audience tabs), CTA `Vind jouw vakman`; contractor entry via header `Ik ben een vakbedrijf` → `/partners`. Search contract unchanged.

**→ [`.cursor/rules/homepage-hero-freeze.mdc`](.cursor/rules/homepage-hero-freeze.mdc)** (`alwaysApply`)

Regression: `npm run test:homepage-hero-freeze`. Only an explicit owner instruction that **names the homepage hero** may override this.

## Homepage marketplace cards freeze

The approved vakbedrijfskaarten in `#vakbedrijven-bij-elyan` are **owner-frozen** as the definitive live look (Dec 16, 2026): premium vertical 4:3 cards on `#F7F7F3`, place chip on photo, no visible Voorbeeld chrome, name+rating row (star/score + count under), middot specialties, reliable availability, price foot (`Richtprijs` + range / `Prijs op aanvraag`) with olive `Bekijk profiel →`, mobile swipe (no mobile nav arrows) + desktop 3–4 grid. Clean photo dissolve handoff; short white band; kicker `VAKBEDRIJVEN` + title `Ontdek top vakbedrijven`; lead `Vind een vakbedrijf voor jouw renovatie.`

**→ [`.cursor/rules/homepage-marketplace-cards-freeze.mdc`](.cursor/rules/homepage-marketplace-cards-freeze.mdc)** (`alwaysApply`)

Regression: `npm run test:homepage-marketplace-cards-freeze`. Only an explicit owner instruction that **names the homepage marketplace cards** may change that look.

## ELYAN Business onboarding header freeze

The charcoal header on `/professionals/onboarding` (`header.ob-top`) is **approved and frozen**.

**→ [`.cursor/rules/elyan-business-header-freeze.mdc`](.cursor/rules/elyan-business-header-freeze.mdc)** (`alwaysApply`)

Regression: `npm run test:onboarding-header-freeze`. Only an explicit owner instruction that **names the ELYAN Business onboarding header** may change it. Welcome content below the header is not part of this freeze.

## ELYAN Business overview freeze

The contractor overview visual direction (`/professionals/workspace` — deep charcoal `#111418`, olive accents, Potentiële omzet panel + crisp chart, commercial metrics, Vandaag schedule, mobile bottom navigation) is **FINAL and frozen** as the definitive Business foundation.

**→ [`.cursor/rules/elyan-business-overview-freeze.mdc`](.cursor/rules/elyan-business-overview-freeze.mdc)** (`alwaysApply`)

Only an explicit owner instruction that **names the ELYAN Business overview** may change that look. Keep the Potentiële omzet panel as the primary financial focal point. All six mobile labels must stay fully visible: Overzicht, Aanvragen, Planning, Klanten, Projecten, Meer. Do not fabricate live business statistics outside the labelled demo preview.

## ELYAN Business design system

Workspace-wide visual identity for all future Business modules.

**→ [`docs/elyan-business/DESIGN-SYSTEM.md`](docs/elyan-business/DESIGN-SYSTEM.md)**  
**→ [`.cursor/rules/elyan-business-design-system.mdc`](.cursor/rules/elyan-business-design-system.mdc)** (`alwaysApply`)

Does not apply to the public marketplace, homepage, partner registration, or ELYAN Control.

## ELYAN Business product architecture

Connected operating platform (workflow, modules, demo, roadmap):

**→ [`docs/elyan-business/PRODUCT-ARCHITECTURE.md`](docs/elyan-business/PRODUCT-ARCHITECTURE.md)**  
Supporting: `WORKFLOW.md`, `MODULES.md`, `CAPABILITY-MATRIX.md`, `ROADMAP.md` in the same folder.

Interactive demo: `?voorbeeld=1` on safe preview hosts (`business-demo-store.js` + `business-demo-app.js`). Simulated only — no production writes.

## Unified search (mandatory)

All work on **hero search**, **homepage discovery**, **contractor marketplace (`/vakmannen`)**, **search API**, **category/service selection**, **location filtering**, **filters**, **sorting**, or **search URLs** must follow:

**→ [`docs/elyan-search/FINAL-SPECIFICATION.md`](docs/elyan-search/FINAL-SPECIFICATION.md)**

Supporting files (same folder): `DECISION-LOG.md`, `DEPENDENCY-MATRIX.md`, `ARCHITECTURE.md`, `DATA-CONTRACTS.md`, `TEST-PLAN.md`.

Rules:

1. One shared taxonomy, query contract, filter registry, sort registry, and production search backend.  
2. Canonical full results surface is `/vakmannen`.  
3. Do not invent a second search architecture.  
4. Do not enable filters/sorts without reliable production data.  
5. Do not silently use demo fixtures as production results.  
6. Do not redesign contractor cards or change branding unless a separate brief says so.  
7. Do not start search implementation phases without explicit product-owner approval of the named phase.

Do **not** duplicate the full specification here — keep one authoritative source of truth.
