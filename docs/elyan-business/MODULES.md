# Module structure

Each module: purpose, core data, primary actions, statuses, relations, empty state, workflow role.

## Overview
- **Purpose:** Daily command center — money attention + today’s work.
- **Core:** Potentiële omzet, metrics, vandaag, attention, KPIs, shortcuts.
- **Actions:** Open appointment, open requests needing response, jump to Planning/Klanten.
- **Empty:** Honest unavailable for live financials; empty vandaag when no appointments.
- **Relations:** Aggregates Opportunities, Appointments, Quotes, Projects.

## Requests & commercial opportunities (Aanvragen)
- **Purpose:** Inbox for new commercial cases (ELYAN + booking link + manual).
- **Actions:** Open, qualify, respond/interest, decline, schedule visit, create quote.
- **Statuses:** new / qualified / visit_planned / quoted / won / lost / expired.
- **Empty:** “Nog geen nieuwe aanvragen.”

## Planning & appointments
- **Purpose:** Calendar of requested vs confirmed visits/meetings.
- **Actions:** Confirm request, schedule, reschedule, complete, add visit notes/photos.
- **Statuses:** requested / confirmed / completed / cancelled / no_show.
- **Relations:** Customer, Opportunity; blocks availability when confirmed.

## Customers
- **Purpose:** Single customer record across channels.
- **Actions:** Add (manual), open history, start opportunity, call/mail.
- **Relations:** Opportunities, appointments, quotes, projects.
- **Empty:** “Nog geen klanten.”

## Quotations
- **Purpose:** Commercial follow-up on priced offers.
- **Actions:** Create from opportunity, send (sim), follow-up, mark accepted/rejected/expired.
- **Statuses:** draft / sent / accepted / rejected / expired.
- **Rule:** Accepted → Project; open quote value feeds potentiële omzet once per opportunity.

## Projects & execution
- **Purpose:** Delivery after win.
- **Actions:** View progress, update status, complete → invoice ready.
- **Statuses:** planned / active / on_hold / completed / cancelled.

## Financial insights
- **Purpose:** Explain attention & trajectory — not a full accounting suite.
- **Metrics:** Potential / won / invoiced / collected; conversion; aging quotes.
- **Rule:** Documented formulas; unknown stays unknown.

## Invoicing & payments *(future)*
- **Purpose:** Issue invoices and record payments after legal/tax readiness.
- **Statuses:** draft / issued / partially_paid / paid / void.
- **Risk:** Regulated — do not ship without accounting/legal review.

## Personal booking link
- **Purpose:** Contractor-owned intake URL for phone/web/social/existing customers.
- **Customer provides:** contact, address, services, description, photos, preferred slots.
- **Contractor receives:** Opportunity in Aanvragen; appointment stays **requested** until confirm.
- **Actions:** Copy link, pause link, preview form.

## Notifications & tasks
- **Purpose:** What needs action today (reply, follow-up quote, confirm slot).
- **Empty:** “Geen openstaande taken.”

## Public business profile
- **Purpose:** Marketplace presence (existing). Keep separate from internal CRM; link from Mijn vakbedrijf.

## Availability
- **Purpose:** Capacity windows for confirmed appointments + booking requests.
- **Existing:** Partial capacity save API.

## Team & permissions *(future)*
- **Purpose:** Owner/admin/field/office roles; audit sensitive actions.

## Account & settings
- **Purpose:** Password, company identity, notification prefs (incremental).
