# Prioritized implementation roadmap

## First operational slice (recommended end-to-end)

**Booking link inquiry → Aanvragen inbox → Confirm appointment → Site-visit notes → Quote draft**

Why: Immediate contractor value, reuses request patterns, proves dual acquisition, mobile-critical, limited legal surface (no invoicing yet).

Dependencies: partner-scoped Opportunity store, booking slug, availability windows, photo upload (can start without photos), appointment confirm vs request distinction.

## Phase order

1. **Opportunity hub** — Unify marketplace + manual + booking-link into one Aanvragen model; customer upsert; no double count rules.
2. **Personal booking link** — Public intake, anti-spam/idempotency, requested appointments.
3. **Planning** — Confirm/reschedule; capacity integration.
4. **Quotations** — Create from opportunity; follow-up tasks; accept → project stub.
5. **Projects** — Lightweight execution statuses.
6. **Financial insights** — Wire potential/won from real priced data; unknown ≠ 0.
7. **Invoicing/payments** — Only after legal/accounting review (BE VAT, credit notes, retention).
8. **Team RBAC + audit** — Before multi-user offices.
9. **EU localization** — Currency/tax packs per country.

## Risks & open decisions

| Topic | Risk / decision needed |
|---|---|
| Invoicing legality | Accounting software partnership vs native? |
| Payment collection | PSP choice; who is merchant of record? |
| Potentiële omzet formula | Owner sign-off on inclusion criteria |
| Booking link SEO/domain | `elyan.be/b/{slug}` vs partner subdomain |
| Photo storage | Retention + GDPR for customer uploads |
| Marketplace vs CRM merge UX | Single inbox filters by `source` |
| Offline/site use | PWA later — not in first slice |

## Explicit non-goals for early phases

- Full ERP/accounting replacement
- Lifestyle redesign of frozen Business UI
- Production deploy of demo store data
- Cross-tenant analytics without isolation review
