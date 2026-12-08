# RentLedger Chennai

A full-stack rent management application for Chennai properties. Manage properties, units, tenants, electricity meter readings, billing, and payments — with clean PDF invoices.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS |
| Backend | Spring Boot 3.3, Java 17+, Maven |
| Database | MySQL 8 |
| PDF | Apache PDFBox 3, NotoSans (₹ support) |
| Auth | Spring Security, JWT |

---

## Features

- **Properties & Units** — manage multiple properties and units, edit water/general maintenance costs per unit
- **Tenants** — add, view, and edit tenant details (name, phone, advance, move-in date)
- **Electricity Meter Readings** — log monthly meter readings per unit with auto-calculated units consumed
- **Billing** — generate monthly bills combining rent, electricity, water, and general maintenance
- **Payments** — record payments (Cash / UPI / Bank), track balance due
- **PDF Invoices** — download clean rent invoices per bill with the ₹ symbol, line-item table, and a PAID stamp when settled
- **Dashboard** — overview of occupancy, collections, and pending dues
- **Reports** — monthly and property-level financial summaries

---

## Project Structure

```
rentledger/
├── src/                        # React frontend
│   ├── components/             # Shared UI components
│   ├── pages/                  # Page components (Dashboard, Properties, Tenants, Billing, etc.)
│   └── lib/                    # API client, formatters, types
├── backend/                    # Spring Boot API
│   ├── src/main/java/in/rentledger/
│   │   ├── controller/         # REST controllers
│   │   ├── service/            # Business logic
│   │   ├── entity/             # JPA entities
│   │   ├── repository/         # Spring Data repositories
│   │   ├── dto/                # Request/response DTOs
│   │   ├── security/           # JWT filter, service
│   │   └── config/             # Security, CORS config
│   └── src/main/resources/
│       ├── application.properties
│       └── fonts/              # NotoSans TTF (₹ symbol support)
├── database/
│   └── schema.sql              # MySQL schema + seed data
├── docker-compose.yml          # MySQL + frontend containers
└── Dockerfile.frontend
```

---

## Getting Started

### Prerequisites

- Java 17+ (tested on Java 26)
- Maven 3.9+
- Node.js 18+ and pnpm
- MySQL 8

### 1. Database setup

```sql
CREATE DATABASE rentledger CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
CREATE USER 'rentledger'@'localhost' IDENTIFIED BY 'rentledger-local';
GRANT ALL PRIVILEGES ON rentledger.* TO 'rentledger'@'localhost';
FLUSH PRIVILEGES;
```

Then apply the schema:
```bash
mysql -u root -p rentledger < database/schema.sql
```

### 2. Backend

```bash
cd backend
mvn spring-boot:run
```

Runs on **http://localhost:8080**

Environment variables (optional — defaults are set for local dev):

| Variable | Default | Description |
|---|---|---|
| `DB_URL` | `jdbc:mysql://localhost:3306/rentledger` | MySQL JDBC URL |
| `DB_USERNAME` | `rentledger` | DB user |
| `DB_PASSWORD` | `rentledger-local` | DB password |
| `JWT_SECRET` | *(dev default set)* | JWT signing secret |
| `ADMIN_EMAIL` | *(dev default set)* | Initial admin email |
| `ADMIN_PASSWORD` | *(dev default set)* | Initial admin password |

### 3. Frontend

```bash
pnpm install
pnpm run dev
```

Runs on **http://localhost:3000** — proxies `/api` requests to the backend automatically.

---

## Key API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/v1/auth/login` | Login, returns JWT |
| `GET` | `/api/v1/properties` | List all properties |
| `GET` | `/api/v1/properties/{id}/units` | List units for a property |
| `PUT` | `/api/v1/units/{id}/maintenance` | Update water & general maintenance costs |
| `GET` | `/api/v1/units/{id}/meter-readings` | List meter readings for a unit |
| `POST` | `/api/v1/units/{id}/meter-readings` | Add a monthly meter reading |
| `GET` | `/api/v1/tenants` | List all tenants |
| `PATCH` | `/api/v1/tenants/{id}` | Edit tenant details |
| `GET` | `/api/v1/bills` | List bills |
| `GET` | `/api/v1/bills/{id}/pdf` | Download bill as PDF |
| `POST` | `/api/v1/payments` | Record a payment |
| `GET` | `/api/v1/dashboard` | Dashboard summary |

---

## PDF Invoices

Each bill can be downloaded as a clean PDF invoice:
- Dark navy header with property name and address
- Tenant info and invoice metadata blocks
- Line-item table: Rent, Electricity (units × ₹/unit), Water, General Maintenance, Previous Dues
- Bold total row, payments recorded, balance due
- Green **PAID** stamp when the bill is fully settled
- ₹ symbol rendered correctly via embedded NotoSans font

---

## License

Private — all rights reserved.
