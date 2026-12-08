# Contract

Supplier sourcing and rating for general contractors. Compare suppliers by the real cost of getting materials to your site, then rate every delivery so the next decision is better.

Contract is a class project for a software engineering course. This repository holds the working web app, the database scripts, and the product documents behind it.

![Landing page](docs/screenshots/landing.png)

## Contents

- [The problem](#the-problem)
- [What the app does](#what-the-app-does)
- [Screenshots](#screenshots)
- [Quick start](#quick-start)
- [How it works](#how-it-works)
- [Project structure](#project-structure)
- [Routes](#routes)
- [Database](#database)
- [Scope and status](#scope-and-status)
- [Product design](#product-design)
- [Team](#team)

## The problem

Materials are 40 to 60 percent of a construction project's cost, but a general contractor keeps only 2 to 5 percent as profit. One bad sourcing choice can wipe out the margin. Purchasing still runs on spreadsheets and phone calls, and audits find that 4 to 8 percent of material spend leaks away through price creep, freight surcharges, and returns nobody credited.

Existing tools each miss a piece of this.

| Tool | Gap |
| :--- | :--- |
| Kojo | Catalogs for mechanical, electrical, and plumbing suppliers, not raw materials like concrete or steel. |
| Toolbx | A storefront owned by one supplier, so a contractor ends up with many logins. |
| ProcurePro | Covers bidding and subcontracts, then stops once the purchase order is signed. |
| Procore | Priced by yearly construction volume and does not track materials by line item. |

None of them give a contractor one simple way to compare suppliers by price and track record together.

## What the app does

1. **Import suppliers.** Paste or upload the CSV you already keep. The app reads the header row, suggests which column is which field, and you confirm the match.
2. **Manage the directory.** Add suppliers and set what each one sells, with unit price, capacity, and delivery rate per km. Suppliers can be deactivated and brought back.
3. **Plan a project.** List the materials and quantities a project needs, set the project tax rate, and enter the distance from each supplier to the site.
4. **Compare landed cost.** Every supplier that can cover the quantity is ranked by price and track record. Sort by best overall, lowest price, nearest, or best rated.
5. **Order and rate.** Place an order, mark it delivered, then rate on time delivery and correct quantity. The ratings feed the next ranking.

## Screenshots

The data below is a demo company with five suppliers and two projects.

| Dashboard | Supplier directory |
| :---: | :---: |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Supplier directory](docs/screenshots/suppliers.png) |

| Supplier catalog | Column matching on import |
| :---: | :---: |
| ![Supplier catalog](docs/screenshots/supplier-catalog.png) | ![Import column mapping](docs/screenshots/import-mapping.png) |

| Project with requirements and orders | Supplier comparison |
| :---: | :---: |
| ![Project detail](docs/screenshots/project.png) | ![Supplier comparison](docs/screenshots/compare.png) |

The layout works on phones too. Tables turn into labeled rows on narrow screens.

<img src="docs/screenshots/compare-mobile.png" alt="Supplier comparison on a phone" width="280">

## Quick start

You need Node.js 20 or newer and Docker.

```bash
docker compose up -d
npm install
cp .env.example .env
npm start
```

Open http://localhost:3000 and sign up. The first user of a company becomes its admin.

The database container loads `sql/schema.sql` and `sql/seed.sql` on first start. It listens on port 3307 so it does not clash with a local MySQL. To start over with an empty database, run `docker compose down -v` and then `docker compose up -d`.

### Configuration

Set these in `.env`. The defaults in `.env.example` match `docker-compose.yml`.

| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `PORT` | `3000` | Port the web app listens on. |
| `COOKIE_SECRET` | `change-me` | Signs the session cookie. Change it outside local development. |
| `DB_HOST` | `127.0.0.1` | MySQL host. |
| `DB_PORT` | `3307` | MySQL port. |
| `DB_USER` | `root` | MySQL user. |
| `DB_PASSWORD` | `rootpass` | MySQL password. |
| `DB_NAME` | `contract` | Database name. |

### Commands

| Command | What it does |
| :--- | :--- |
| `npm start` | Runs the app with the values in `.env`. |
| `npm test` | Runs the unit tests with the Node test runner. |

## How it works

### Landed cost

```text
landed cost = (material + delivery) x (1 + tax rate)
```

- **Material** is the unit price times the quantity.
- **Delivery** is the distance in km times the supplier's delivery rate per km.
- **Tax rate** is set on each project and defaults to 5 percent.

### Ranking

Each offer gets a score out of 1.

```text
score = 0.7 x (cheapest landed cost / this landed cost) + 0.3 x (average rating / 5)
```

The average rating is the mean of the on time score and the quantity score across all rated orders for that supplier. A supplier with no ratings is treated as a 3 out of 5 so new suppliers are neither rewarded nor punished.

### Safeguards

- **Companies are separated.** Every query is scoped to the signed in user's company, so one company never sees another's suppliers, projects, or prices.
- **Orders are transactions.** Placing an order records it and reduces the supplier's capacity in one step. If anything fails, nothing is saved.
- **No double ordering.** A material can be ordered only once per project.
- **Concurrent edits are caught.** Orders carry a `version_id`. Marking an order delivered fails if someone else changed it first.
- **Sessions.** Signed, HTTP only, same-site cookies that last 8 hours. Passwords are hashed with scrypt.

## Project structure

```text
.
├── src/
│   ├── app.js              Express setup and route wiring
│   ├── config.js           Reads environment variables
│   ├── db.js               MySQL pool and transaction helper
│   ├── lib/                Pure logic: landed cost, ranking, CSV, column matching, parsing
│   ├── middleware/         Login check and page rendering helpers
│   ├── routes/             auth, dashboard, suppliers, import, projects, ratings
│   └── views/              Handlebars layouts, pages, and partials
├── public/css/app.css      Stylesheet
├── sql/                    schema.sql and seed.sql
├── etl/                    SQL script and PDF for loading the course's sample data files
├── tests/                  Unit tests
├── docs/screenshots/       Images used in this file
├── ERModel.md              Entity relationship diagram
└── docker-compose.yml      MySQL for local development
```

The app is a server rendered Express site. Handlebars builds the pages and HTMX swaps small parts of a page, such as a table row, without a full reload. There is no separate API.

## Routes

All routes except the first group need a signed in user.

| Area | Routes |
| :--- | :--- |
| Public | `GET /`, `GET/POST /login`, `GET/POST /signup`, `POST /logout` |
| Dashboard | `GET /dashboard` |
| Suppliers | `GET /suppliers`, `GET/POST /suppliers/new`, `GET /suppliers/:id`, `GET/POST /suppliers/:id/edit`, `POST /suppliers/:id/deactivate`, `POST /suppliers/:id/reactivate` |
| Supplier catalog | `POST /suppliers/:id/catalog`, `POST /suppliers/:id/catalog/:catalogId`, `POST /suppliers/:id/catalog/:catalogId/delete` |
| Import | `GET /suppliers/import`, `POST /suppliers/import/preview`, `POST /suppliers/import` |
| Projects | `GET /projects`, `GET/POST /projects/new`, `GET /projects/:id`, `GET/POST /projects/:id/edit`, `POST /projects/:id/delete` |
| Requirements | `POST /projects/:id/requirements`, `POST` and `DELETE /projects/:id/requirements/:reqId` |
| Compare | `GET /projects/:id/compare`, `POST /projects/:id/distances` |
| Orders | `POST /projects/:id/orders`, `POST /projects/:id/orders/:orderId/deliver` |
| Ratings | `GET/POST /projects/:id/orders/:orderId/rating`, with `/new`, `/edit`, and `/delete` |

## Database

MySQL 8.4 with the schema in 3NF. The full diagram, with built and planned tables marked, is in [ERModel.md](ERModel.md).

| Table | Status | Holds |
| :--- | :--- | :--- |
| `organizations` | Built | One row per company. |
| `users` | Built | Accounts with a role and seat status. |
| `suppliers` | Built | Supplier profiles with license, trade name, contact details, and description. |
| `categories`, `master_materials` | Built | The standard material list, such as Rebar 12mm in tons. |
| `supplier_catalogs` | Built | What each supplier sells, with price, capacity, and delivery rate. |
| `projects`, `project_requirements` | Built | Projects and the materials each one needs. |
| `project_supplier_distances` | Built | Distance from each supplier to each project. |
| `orders` | Built | Purchase orders with a `version_id` for safe concurrent edits. |
| `ratings` | Built | One rating per order. |
| `supplier_notes`, `price_history` | In the schema, no screens yet | Notes and past purchases. The ETL script fills both. |
| `delivery_proofs`, `supplier_status_history`, `column_mappings`, `audit_logs` | Planned | Not in the schema yet. |

Two views keep the comparison query simple. `v_supplier_ratings` averages ratings per supplier and `v_supplier_rankings` joins active suppliers, their catalogs, and those averages.

## Scope and status

| Tag | Meaning |
| :--- | :--- |
| 🟢 **MVP** | In the first release. |
| 🔵 **Full scope** | Planned for later. |

| Feature | Status |
| :--- | :--- |
| Supplier directory with create, edit, deactivate | 🟢 Built |
| CSV import with suggested column matching | 🟢 Built |
| Projects with material requirements | 🟢 Built |
| Landed cost comparison with four sort options | 🟢 Built |
| Orders, delivery, and ratings | 🟢 Built |
| Company separation and signed in sessions | 🟢 Built |
| Excel file import | 🔵 Planned. Today the import takes CSV only. |
| Remember a column mapping for the next upload | 🔵 Planned |
| Team invites, seat billing, and roles beyond admin | 🔵 Planned. Every signup is an admin. |
| Supplier portal for suppliers to edit their own catalog | 🔵 Planned |
| Delivery confirmation with photo proof | 🔵 Planned |
| Vendor scorecard, flagging, and blacklisting | 🔵 Planned |
| Audit log of every change | 🔵 Planned |
| Four part weighted score | 🔵 Planned. Today the score is price and rating. |
| ROI calculator | 🔵 Planned |

Out of scope on purpose: full Kanban or Gantt project management, which other tools already do well.

## Product design

### Page map

```mermaid
graph TD
A[Homepage] --> B(Login)
A --> C(Sign Up)
A --> D(Dashboard)
D --> D1(Supplier Directory)
D --> D2(Projects)
D1 --> D1a(Import Spreadsheet)
D1 --> D1b(Supplier Profile)
D2 --> D2a(New Project)
D2 --> D2b(Project Detail)
D2b --> D2b1(Material Requirements)
D2b --> D2b2(Compare Suppliers)
D2b --> D2b3(Rate Delivery)
```

The supplier portal and account settings pages from the original plan are not built yet.

### Use cases

```mermaid
graph LR
    subgraph ActorsGC[" "]
        direction TB
        GCAdmin["GC Admin"]
        GCPM["GC Project<br/>Manager"]
        GCExec["GC Executive"]
    end

    subgraph SYS["Supplier Sourcing and Rating System"]
        UC3(("Create or Manage<br/>Project"))
        UC4(("Define Material<br/>Requirements"))
        UC5(("Compare and Rank<br/>Suppliers"))
        UC9(("Place Order"))
        UC6(("Rate Supplier<br/>After Delivery"))
        UC10(("Confirm Delivery<br/>Full Scope"))
        UC1(("Manage Supplier<br/>Directory"))
        UC2(("Manage Material<br/>Catalog and Pricing"))
        UC7(("View Vendor<br/>Scorecard Full Scope"))
        UC8(("Flag or Blacklist<br/>Supplier Full Scope"))
        UC11(("Import Supplier<br/>Spreadsheet"))
    end

    subgraph ActorsMS[" "]
        direction TB
        MS["Material<br/>Supplier"]
    end

    classDef mvp fill:#dcfce7,stroke:#16a34a,stroke-width:2px
    classDef full fill:#dbeafe,stroke:#2563eb,stroke-width:2px,stroke-dasharray:5 5
    class UC1,UC2,UC3,UC4,UC5,UC6,UC9,UC11 mvp
    class UC7,UC8,UC10 full

    GCPM --> UC3
    GCPM --> UC4
    GCPM --> UC5
    GCPM --> UC9
    GCPM --> UC6
    GCPM --> UC10
    GCAdmin --> UC1
    GCAdmin --> UC8
    GCAdmin --> UC11
    GCExec --> UC7
    MS --> UC2

    UC5 -. includes .-> UC2
    UC5 -. includes .-> UC7
    UC6 -. extends .-> UC7
    UC9 -. includes .-> UC5
    UC10 -. extends .-> UC6
    UC11 -. includes .-> UC1
```

Green circles are MVP use cases and blue dashed circles are full scope.

| Use case | Actor | Scope |
| :--- | :--- | :--- |
| Manage supplier directory | GC Admin | 🟢 MVP |
| Import supplier spreadsheet | GC Admin | 🟢 MVP |
| Manage material catalog and pricing | Material Supplier | 🟢 MVP |
| Create or manage project | GC Project Manager | 🟢 MVP |
| Define material requirements | GC Project Manager | 🟢 MVP |
| Compare and rank suppliers | GC Project Manager | 🟢 MVP |
| Place order | GC Project Manager | 🟢 MVP |
| Rate supplier after delivery | GC Project Manager | 🟢 MVP |
| Confirm delivery | GC Project Manager | 🔵 Full scope |
| View vendor scorecard | GC Executive | 🔵 Full scope |
| Flag or blacklist supplier | GC Admin | 🔵 Full scope |

### User stories

- **Project manager.** I want to enter the quantities a project needs, so I can compare the total landed cost across every matching supplier.
- **Project manager.** I want to rate suppliers on punctuality and quantity after each delivery, so my team keeps a reliable record.
- **Executive or admin.** I want to add teammates to our company account with per-seat billing, so a growing procurement team can work together. *Planned.*
- **Executive or admin.** I want an audit log, so I can see who changed an order or a rating. *Planned.*
- **Material supplier.** I want to keep my own catalog and freight rates up to date, so contractors see accurate quotes. *Planned.*

### Planned business model

- Companies subscribe as one organization with a set number of seats, for example 3 on a Starter plan and 10 on a Growth plan, with a fee per extra seat.
- Roles: Admin for billing, invites, and audit logs. Project Manager for requirements, comparison, and orders. Field Inspector for delivery photos and ratings.
- Proof of delivery photos would back each rating with the quantity that really arrived.
- Flat monthly pricing of 199 dollars for Starter and 499 dollars for Growth, with an ROI calculator to show the saving from catching one pricing error.

## Team

| Name | Student ID |
| :--- | :--- |
| Dimas Dermawan | M11402825 |
| 陳韋翰 (Hank Chen) | M11505112 |
