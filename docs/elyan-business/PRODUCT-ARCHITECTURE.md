# ELYAN Business — Product Architecture

**Status:** Product architecture + interactive demonstration (Dec 2026).  
**Visual foundation:** Frozen dark enterprise system — see `DESIGN-SYSTEM.md`.  
**Code reference:** `/professionals/*` workspace; demo isolated via `?voorbeeld=1` on safe preview hosts.

## Strategic intent

ELYAN Business is a **daily operating platform** for renovation/construction companies — not a marketing dashboard. Value comes from connected commercial and operational workflow: less retyping, clearer next actions, trustworthy money concepts, mobile-first site use + desktop office admin.

## Existing platform (inspected)

| Area | State | Notes |
|---|---|---|
| Auth / memberships | Working (production) | Invite login, session, partner isolation via API |
| Onboarding | Working | Draft → submit → review → publish profile |
| Public marketplace profile | Working | Separate from Business chrome; do not redesign here |
| Partner requests (Aanvragen) | Working (API) | List / get / respond; contact release on interest |
| Availability / capacity | Partial | Save capacity exists; not full calendar |
| Company / profile edit | Working | Partner company + profile screens |
| Overview UI | Working (UI) | Frozen dark overview; live financials not wired |
| Planning / Klanten / Projecten / Boekingslink | Navigation only | Placeholders until backends exist |
| Quotations / Invoicing / Payments / Team RBAC | Missing | No production modules |
| Personal booking intake | Missing | No public contractor intake URL productized |
| Control (ELYAN ops) | Separate product | Out of Business contractor scope |

**Rule:** A navigable screen ≠ a working feature. Demo screens are labelled **simulatie**.

## Architecture principles

1. **One company graph** — Customer, Opportunity (inquiry), Appointment, Quote, Project, Invoice, Payment linked by stable IDs.
2. **Dual acquisition** — Opportunities from ELYAN marketplace **or** contractor-owned booking link / phone (manual entry). Same objects, different `source`.
3. **No double entry** — Creating a quote from an opportunity reuses customer, address, service scope; converting an accepted quote seeds the project.
4. **Honest money** — Potentiële omzet ≠ gewonnen ≠ gefactureerd ≠ geïnd ≠ winst. Unknown ≠ 0.
5. **Demo isolation** — `?voorbeeld=1` uses in-browser store only (`sessionStorage`). No API writes, emails, or payments.
6. **Reuse chrome** — `pro-shell.js` + `elyan-business.css` tokens; no second design language.

## Logical domain model

```
PartnerCompany
  ├── BookingLink (slug, active, availability rules)
  ├── TeamMember[] (future RBAC)
  ├── Customer[]
  │     └── Opportunity[]  (inquiry / commercial case)
  │           ├── Appointment[]   (requested vs confirmed)
  │           ├── Quote[]
  │           │     └── Project?  (on acceptance)
  │           └── Notes / Photos / Tasks
  ├── Project[] → Invoice[] → Payment[]
  └── Notification / Task inbox
```

### Opportunity lifecycle statuses

`new` → `qualified` → `visit_planned` → `quoted` → `won` | `lost` | `expired` | `cancelled`

Open **potentiële omzet** includes only eligible open opportunities with **priced** estimate or linked open quote value — never unpriced guesses; never won/lost/expired/cancelled; one commercial value per opportunity (no request+quote double count).

### Appointment types

| Type | Meaning |
|---|---|
| Requested | Customer preferred slot via booking link — not confirmed |
| Confirmed | Contractor locked slot — blocks capacity |
| Completed / No-show / Cancelled | Terminal |

### Quote → Project

Only `accepted` quotes create projects. Outstanding quotes remain commercial follow-up, not execution.

## Module map

See `MODULES.md`. Primary mobile tabs: Overzicht · Aanvragen · Planning · Klanten · Projecten · Meer. Desktop sidebar adds Mijn vakbedrijf, Boekingslink, Instellingen; Meer also reaches Offertes, Financieel, Taken.

## Security & scale (plan — not implemented here)

- Partner-scoped data isolation on every query; never cross-tenant reads.
- Role-based permissions (owner / admin / field / office) before multi-user writes.
- GDPR: lawful basis, retention, export/delete, minimal customer PII in logs.
- Audit trail on quote accept, invoice issue, payment record.
- EU expansion: locale, currency, VAT/invoicing rules — legal review before regulated invoicing go-live.
- Avoid premature microservices; extend `api/professionals` + partner-scoped stores first.

## Delivery in this phase

1. Architecture + workflow + module definitions + roadmap (docs).
2. Connected interactive **demo** for Dakwerken Van Hecke (simulated).
3. Clear capability matrix: existing / simulated / missing.
4. No production deploy, no DB migrations, no auth redesign.
