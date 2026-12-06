# Connected business workflow

Canonical lifecycle for ELYAN Business:

**Customer inquiry → Qualification → Appointment → Site visit → Quotation → Acceptance → Project → Completion → Invoicing → Payment → Aftercare**

## Stage contracts

| Stage | Actor | System outcome | Next actions |
|---|---|---|---|
| Inquiry | Customer (marketplace, booking link) or contractor (phone/manual) | Opportunity `new` + Customer upsert | Qualify / decline / request info |
| Qualification | Contractor | Opportunity `qualified` (+ optional estimate) | Schedule visit |
| Appointment | Contractor confirms requested or creates slot | Appointment `confirmed` (not merely requested) | Site visit |
| Site visit | Field user | Notes + photos on Opportunity/Appointment | Draft quote |
| Quotation | Office | Quote `sent` / `open` linked to Opportunity | Follow-up task |
| Acceptance | Customer / contractor record | Quote `accepted`; Opportunity `won` | Create Project |
| Project | Field + office | Project `active` with milestones | Complete |
| Completion | Contractor | Project `completed` | Issue invoice |
| Invoicing | Office | Invoice `issued` (≠ payment) | Collect |
| Payment | Office | Payment recorded; Invoice `paid` | Aftercare |
| Aftercare | Contractor | Task / note; optional review ask | Archive |

## Relationship rules

- One **Customer** may have many Opportunities.
- One Opportunity owns Appointments, Quotes, and at most one active Project path from a won quote.
- Marketplace inquiry and booking-link inquiry create the **same** Opportunity type with different `source`.
- Manual phone capture creates Customer + Opportunity without forcing customer account signup.
- Appointment **request** from booking link never auto-confirms; capacity is reserved only on confirm.
- Prevent duplicate submissions: idempotency key on public intake (email+day+service fingerprint) — planned for production.
- Prevent double bookings: confirmed appointments consume availability windows — planned with capacity calendar.

## Demo story (Dakwerken Van Hecke)

Consistent fictional thread used in the interactive preview:

1. **Sofie Peeters** (Mechelen) — ELYAN inquiry dakrenovatie → confirmed plaatsbezoek today 09:00 → open quote €42.200.
2. **Tom Jacobs** (Bonheiden) — booking-link lead dakisolatie → werfbespreking today 14:30 → accepted quote → active project.
3. **Els Vermeulen** (Putte) — phone/manual + open request needing response.
4. **Mark De Smet** — marketplace inquiry pending qualification.

Financial demo figures on Overview remain illustrative and must stay labelled as voorbeeld.
