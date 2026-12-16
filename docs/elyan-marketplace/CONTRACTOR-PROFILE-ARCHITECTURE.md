# ELYAN contractor public profile — architecture (v1)

Status: foundation shipped on `/vakbedrijf-demo` (2026-12-17). Live `/vakmannen/:slug` still uses the thinner `renderProfile` path until snapshot + dashboard catch up.

## Goals

- One modular profile model for sole traders and multi-trade / multi-branch firms
- Optional fields hide when empty (no public placeholders)
- Structured data suitable for future search filters / compare
- International-ready fields (locale, currency, countryCode) without BE-only hardcoding in the contract
- ELYAN identity preserved; Booking-like information hierarchy

## Public contract

Source of truth (client normalize): `js/profile/vbd-profile-model.js` → `ElyanProfileModel.normalize(raw)`

Key groups:

| Group | Purpose |
|-------|---------|
| identity | displayName, logo, website, categories[], verified, place |
| overview | description, years, specialties, strengths, clientTypes, languages, stats |
| facilities | catalog ids from `FACILITY_CATALOG` (filter-ready) |
| services | multi-category services with optional price/availability/photos |
| rates | comparable price models (range/from/fixed/on_request) + VAT/includes |
| projects | portfolio cards |
| reviews | /5 only; example vs verified; optional distribution |
| availability | status enum + visit/start/response/duration/updatedAt |
| process | ordered workflow steps |
| verification | ELYAN-checked vs self-declared vs guarantees |
| contact | official public fields + social |
| branches / areas | multi-location hooks |

Demo payload: `js/profile/vbd-profile-demo-data.js` (`exampleData: true`).

Hydration: `js/profile/vbd-profile-hydrate.js` on `/vakbedrijf-demo`.

## Navigation (demo)

Overzicht · Diensten · Prijzen · Realisaties · Reviews · Over het bedrijf · Contact  
Sticky subnav with active section indicator (existing IntersectionObserver).

## Live production bridge (still required)

| Gap | Current | Needed |
|-----|---------|--------|
| Snapshot schema | single `primaryCategoryId`, limited story/pricing | extend `server/public-snapshot.js` with facilities, process, multi-category, stats, public contact policy |
| Onboarding draft | BE-centric company/craft/offer domains | new optional domains: facilities[], process[], portfolio projects, verification declarations |
| Dashboard edit | `partner-profile.js` summary + link to onboarding only | modular post-publish editor for optional public blocks (facilities, process, rates metadata, portfolio, public contact toggles) |
| Reviews | Google deferred; no invent on live | keep block; native ELYAN reviews later |
| Calendar booking | demo-only fake slots | API-backed availability later |
| Taxonomy | BE Category Intelligence | market packs / locale labels |
| Area map | BE postcode ranges on demo | country-aware area packs (postal ranges / admin areas / radius) |

### Dashboard fields not yet editable end-to-end

Partners can change core company/craft/offer data via `/professionals/onboarding`. These modular public fields exist in the demo contract but are **not** yet persisted or editable in the Business dashboard:

- Multi-category public list beyond primary craft
- Facility catalog toggles
- Process / workflow steps
- Structured rates (VAT, includes/excludes, updatedAt)
- Portfolio projects (cards + before/after)
- Company stats (“Het bedrijf in cijfers”)
- Public contact policy (which official fields to show)
- Self-declared certifications vs ELYAN-checked verification items
- Multi-branch / multi-area records

Until those ship, live `/vakmannen/:slug` continues on the thinner PublicSnapshot path.

## Trust & compliance

- Never invent reviews/ratings on live partner accounts
- Never show “geverifieerd” without real verification flags
- Do not publish confidential verification documents or private PII
- Website is secondary; ELYAN place-visit request stays primary CTA
- Demo/example data must stay labelled

## Files added/changed (foundation)

- `js/profile/vbd-profile-model.js`
- `js/profile/vbd-profile-demo-data.js`
- `js/profile/vbd-profile-hydrate.js`
- `css/elyan-profile-modules.css`
- `vakbedrijf-demo.html` (nav, availability extras, modular sections)
- this document

## Tests (manual)

- `/vakbedrijf-demo` desktop + 390px: nav, gallery, availability extras, overview stats, facilities, rates, projects, reviews /5 + distribution, process, verification, official contact, primary booking CTA
- Empty optional section: temporarily clear `facilities` in demo data → section + nav link hide
- Live profile unchanged until snapshot wiring
