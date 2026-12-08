# RentLedger Chennai — Delivery Outcomes

## 1. Authentication and application security
- [x] Login (JWT)
- [x] One landlord (single admin login).
- [x] A single admin account is bootstrapped from environment variables.
- [x] All business APIs require a valid signed JWT.
- [x] Passwords are encoded; no default production credential is embedded.

## 2. Property, unit, and tenant management
- [x] Properties and units CRUD, tenant CRUD (name, phone, advance, move-in date, vacate)
- [x] 2 properties: House A has 4 rental units, House B has 3 rental units (seed these on first run).
- [x] Each unit has one active tenant at a time.
- [x] Fixed monthly per unit: rent, water maintenance, general maintenance (editable per unit).
- [x] Electricity rate is configurable per property.
- [x] Tenant history remains queryable after vacating. Exactly one tenant may be active on a unit at a time.
- [x] Vacating ends the active tenancy rather than deleting records; property and unit deletion is guarded when history exists.

## 3. Dashboard and monthly billing
- [x] Dashboard: total expected vs collected this month, pending dues, unit-wise status (Paid / Partial / Pending)
- [x] Monthly billing screen: pick property and month, show all units in a table, enter only the current meter reading, and the bill calculates live
- [x] Electricity is metered per unit:
  - [x] units consumed = current reading - previous reading
  - [x] electricity bill = units consumed x rate per unit (rate is configurable per property)
- [x] Previous reading is auto-filled from the last month's current reading. Reject if current < previous.
- [x] Total bill = rent + water + general maintenance + electricity (+ optional previous dues).
- [x] Generate the bill once per unit per month (unique constraint on unit + month + year).
- [x] Billing service uses India Standard Time and Asia/Kolkata.
- [x] A unit's prior meter reading is derived from the last saved reading, defaulting to zero for its first reading; server calculations are authoritative.
- [x] Browser live calculations are previews only; lower-than-previous readings are rejected by the backend.

## 4. Payments and dues
- [x] Mark payment (full/partial, mode: Cash/UPI/Bank, date), with dues carried forward
- [x] Full or partial payments are separate dated records; outstanding balances are derived from payments, and unpaid amounts remain visible as prior dues for future billing.
- [x] Transactions and database uniqueness prevent duplicate monthly bills.
- [x] Validate monetary values, meter values, payment mode, and dates; mutation operations are transactional.

## 5. Bill history, PDF, and WhatsApp
- [x] Bill history per unit and per tenant
- [x] Download bill as PDF, plus a "Share on WhatsApp" button with a prefilled message
- [x] PDFs are generated from persisted bill/payment data.
- [x] WhatsApp links open the user's own WhatsApp client without sending automatically.

## 6. Monthly reporting
- [x] Monthly report with CSV export
- [x] CSV output is escaped correctly.

## 7. Database and operations
- [x] Tables: property, unit, tenant, meter_reading, bill, payment. Provide the schema SQL, proper foreign keys and indexes.
- [x] Complete working code (no partial snippets), with application.properties using env variables
- [x] README with setup steps, API list and sample data
- [x] Provide `.env.example` and repeatable local Docker Compose setup; credentials/secrets are environment-only.

## 8. Frontend, usability, and quality
- [x] Responsive UI that works well on mobile, since the landlord will mostly use a phone
- [x] Clean code, minimal comments, industry-standard naming
- [x] Frontend uses React (Vite) + Tailwind, Axios, React Router.
- [x] Backend uses Spring Boot 3 (Java 17), Spring Data JPA, Spring Security + JWT, MySQL, Lombok, Validation.
- [x] Use layered structure: controller / service / repository / dto / entity. Global exception handler. Use BigDecimal for all money fields.
- [x] Frontend sample-data mode is clearly labeled; the configured live mode uses the Spring Boot API.
- [x] Include a synchronized `public/manus-routes.json` manifest for every client page route.
