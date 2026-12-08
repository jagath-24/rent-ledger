# RentLedger Chennai — Implementation Plan

## Product and delivery approach

Build a complete, independently runnable rent-management application for one Chennai landlord. The Java service is the source of truth for authentication, validation, billing, payment allocation, persistence, exports, and PDF generation. The React client is the mobile-first landlord workspace and calls that API when configured. The hosted Web preview should remain useful without external credentials: it starts in an explicit, clearly identified sample-data mode, while the local Docker Compose workflow starts the actual Spring Boot API and MySQL and documents the exact live API configuration. Do not write to the platform-shared database during implementation or validation.

The billing service will use India Standard Time and `Asia/Kolkata`, `BigDecimal` for all rupee amounts, and a year/month representation with a unique `(unit_id, billing_year, billing_month)` key. Meter consumption and charge calculations are server-authoritative; browser live calculations are previews only. Prior-month meter reading is derived from the last saved reading for that unit (and defaults to zero for the first reading); a current reading below the prior reading is rejected. An optional previous-dues amount is added to the monthly bill. Partial and full payments are separate dated records; totals and outstanding balances are derived from payments, and unpaid amounts remain visible as prior dues for future billing. A transaction and database uniqueness constraint prevent duplicate monthly bills.

Tenant history remains queryable after vacating. Exactly one tenant may be active on a unit at a time. Property and unit deletion will be guarded when history exists; vacating ends the active tenancy rather than deleting records. A single admin account is bootstrapped from environment variables, and all business APIs require a valid signed JWT. Passwords are encoded; no default production credential is embedded.

## Project structure

- `frontend/`: Vite, React, TypeScript, Tailwind, React Router, Axios. Responsive dashboard, property/unit and tenant management, monthly billing and meter entry, payment recording, bill/unit/tenant history, PDF download, WhatsApp sharing, monthly report and CSV export. An explicit sample-data adapter is isolated from the live Axios API adapter.
- `backend/`: Maven Spring Boot 3 / Java 17 service. Packages separated into `controller`, `service`, `repository`, `dto`, `entity`, `security`, `config`, and `exception`; Jakarta validation; JWT authentication; global problem-response handler; PDF and CSV endpoints.
- `database/schema.sql`: normalized MySQL schema for `property`, `unit`, `tenant`, `meter_reading`, `bill`, and `payment`, with foreign keys, uniqueness and query indexes, plus idempotent sample property/unit data for House A (4 units) and House B (3 units).
- `docker-compose.yml`, root `Dockerfile`/service files as applicable, `.env.example`, and `README.md`: repeatable local setup and API documentation. Secrets are environment-only.
- `public/manus-routes.json`: route manifest for all browser pages.

## Required scope

1. One landlord/admin login with JWT, protected application routes and APIs.
2. Dashboard for current-month expected/collected amounts, pending balances, and unit-level paid/partial/pending status.
3. Property and unit create/read/update/delete where safe; tenant create/read/update, move-in, and vacate, including contact, advance, and date.
4. Monthly billing by property and month; one row per unit; previous meter reading shown read-only; enter only current meter reading; show live estimated electricity and total; authoritative generate/save endpoint.
5. Editable per-unit monthly rent, water maintenance and general maintenance; configurable electricity rate per property; optional prior dues; duplicate and decreasing-meter protections.
6. Full or partial payment, Cash/UPI/Bank mode, payment date, payment history and remaining dues carried forward.
7. Bill history by unit and tenant, bill PDF, and WhatsApp deep link with prefilled bill summary.
8. Monthly report and CSV export.
9. SQL schema, foreign keys/indexes, sample data, responsive mobile interface, environment-based application configuration, and setup/API/sample-data documentation.

## API and data boundaries

Use `/api/v1/auth/login`, `/api/v1/dashboard`, `/api/v1/properties`, `/api/v1/units`, `/api/v1/tenants`, `/api/v1/billing/monthly`, `/api/v1/bills`, `/api/v1/payments`, and `/api/v1/reports/monthly`. DTOs are distinct from entities. The client never decides persisted totals or authorization. Validate month/year, positive or zero monetary values as appropriate, meter values, payment mode, phone and date input. Bill and payment mutation operations are transactional. PDFs are generated from persisted bill/payment data; WhatsApp links open the user's own WhatsApp client without sending automatically. CSV output is escaped correctly.

## Design direction

Three distinct candidate styles (tail-sampled probabilities, each below 0.10):
- **Madras Ledger / coastal indigo and brass** — 0.08
- **Quiet botanical rental journal** — 0.06
- **Hard-edged neon property control room** — 0.04

**Chosen style: Madras Ledger / coastal indigo and brass**, adapted as a calm, legible financial utility for frequent phone use.

- **Design Movement:** Contemporary South Indian editorial meets practical ledger typography; subtle nods to Chennai's indigo coast and warm brass hardware, without ornamental clutter.
- **Core Principles:** At-a-glance money status; one-thumb, one-task-at-a-time interactions; trustworthy financial hierarchy; useful density without tiny text.
- **Color Philosophy:** Ink-indigo navigation conveys stability; warm off-white surfaces feel like a well-kept paper ledger; restrained brass highlights the primary action; green, amber and red are reserved for clear payment states.
- **Layout Paradigm:** Phone-first stacked ledger cards with bottom navigation and a prominent month/property control; wider screens expand into a compact table and side navigation rather than stretching phone controls.
- **Signature Elements:** Brass-edged total cards; fine ledger rules and tabular rupee numerals; concise status chips paired with text labels and icons.
- **Interaction Philosophy:** Large tap targets, visible save/confirmation states, progressive disclosure for secondary details, destructive actions guarded and historical records preserved.
- **Animation:** Short 140–200ms opacity/height transitions for panels and route changes; subtle status confirmation; no motion-dependent meaning and honor reduced-motion preference.
- **Typography System:** Manrope for interface headings and labels; Inter for body text and numerals with tabular-number support; mobile body text at least 15px and comfortable line height.
- **Brand Essence:** A dependable rent ledger for a Chennai landlord, built to settle the month from a phone. Personality: composed, precise, neighborly.
- **Brand Voice:** Headlines are brief and action-oriented; controls use familiar rental terms; confirm money before saving. Examples: “This month, at a glance.” “Record the reading; we’ll work out the bill.”
- **Wordmark & Logo:** “RentLedger” wordmark with a compact custom house-roof outline intersecting a two-line ledger mark; avoid a generic building stock icon.
- **Signature Brand Color:** Deep Bay Indigo, used sparingly as the identity anchor.

## Implementation workflow

After approval: create a detailed `TODO.md` preserving each requested behavior; configure language diagnostics before writing app source; implement the backend/domain/database then the frontend and sample-data mode; add local Compose setup and documentation; run available language diagnostics and relevant Maven/npm checks, inspect route manifest and configuration, fix actionable issues, then deliver the project and preview status. Do not publish without an explicit publishing request.
