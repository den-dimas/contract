# Contract

Supplier sourcing and rating for general contractors. Ask suppliers for quotes, compare them by the real cost of getting materials to your site, award the best one, then rate every delivery so the next decision is better.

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

The app has two sides. Contractor staff (admin, project manager, inspector, executive) run projects and buy. Suppliers get their own portal to sell.

**For suppliers**

1. **Join by invite.** Staff create a one-time invite link from the supplier's page. The supplier opens it, sets a password, and lands in their portal.
2. **Stock the shelf.** In "My shelf" a supplier lists goods (concrete, rebar, timber) and services (crane rental, pump truck, work crews) with price, capacity, delivery rate per km, lead time, minimum order, and a note. Items can be hidden without deleting them.
3. **Answer RFQs.** The RFQ inbox has "Needs reply", "Quoted" and "Closed" tabs. A supplier enters a price per item, a delivery fee, a lead time and a price expiry date, and sees the total update while typing. They can revise until the deadline, withdraw, or decline with a reason. They never see rival prices.
4. **Follow orders.** After an award the supplier sees the orders they won, the delivery status and the ratings they got.

**For contractors**

1. **Import or add suppliers.** Paste or upload the CSV you already keep. The app reads the header row, suggests which column is which field, and you confirm the match.
2. **Qualify suppliers.** Mark each supplier as preferred, qualified, not checked yet, or blocked. Blocked suppliers never appear in new RFQs or rankings.
3. **Create an RFQ.** Pick a project, and the items it still needs are filled in. Add other materials or services, set the quote deadline and the date the goods are needed on site, then choose who to invite. Quick buttons pick "Preferred only" or "Preferred + qualified".
4. **Compare bids and award.** The bid table puts every quote side by side with materials, delivery fee, tax, landed cost, arrival date, rating and qualification, and marks a recommended pick. Quotes given by phone can be typed in by staff. Awarding creates the orders and tells every supplier the result. The table downloads as CSV.
5. **Track and rate.** Mark an order delivered, then rate it 1 to 5 stars for on time, quantity and quality.
6. **Read the scorecard.** Every supplier page shows averages, a trend, the on-time rate, the quote response rate, and a verdict of Prefer, Use with care or Avoid. It suggests a qualification change when the record disagrees with the label.
7. **See the big picture.** The dashboard lists what needs attention today. The insights page has a supplier leaderboard, an avoid list, spend by category and by project, RFQ savings and a price trend.

Both sides get in-app notifications for new RFQs, new quotes, awards and ratings.

The older direct flow still works. On a project you can enter the distance to each supplier, compare shelf prices with the landed cost, and order straight from the list without an RFQ.

## Screenshots

The data below is the demo company loaded by `sql/demo.sql`.

| Dashboard | Bid comparison |
| :---: | :---: |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Bid comparison](docs/screenshots/bid-comparison.png) |

| New RFQ with supplier picks | RFQ list |
| :---: | :---: |
| ![New RFQ](docs/screenshots/rfq-new.png) | ![RFQ list](docs/screenshots/rfqs.png) |

| Supplier scorecard | Insights |
| :---: | :---: |
| ![Supplier scorecard](docs/screenshots/scorecard.png) | ![Insights](docs/screenshots/insights.png) |

| Supplier portal | Supplier shelf |
| :---: | :---: |
| ![Supplier portal](docs/screenshots/portal.png) | ![Supplier shelf](docs/screenshots/portal-shelf.png) |

| Supplier answering an RFQ | Supplier directory |
| :---: | :---: |
| ![Supplier quote form](docs/screenshots/portal-quote.png) | ![Supplier directory](docs/screenshots/suppliers.png) |

| Project with requirements and orders | Direct comparison |
| :---: | :---: |
| ![Project detail](docs/screenshots/project.png) | ![Direct comparison](docs/screenshots/compare.png) |

| Column matching on import |
| :---: |
| ![Import column mapping](docs/screenshots/import-mapping.png) |

The layout works on phones too. Tables turn into labeled cards on narrow screens, and the bid table keeps the item column pinned while you swipe.

<img src="docs/screenshots/dashboard-mobile.png" alt="Dashboard on a phone" width="280">

## Quick start

You need Node.js 20 or newer and Docker.

```bash
docker compose up -d
npm install
cp .env.example .env
npm start
```

Open http://localhost:3000. The database container loads `sql/schema.sql`, `sql/seed.sql` and `sql/demo.sql` on first start, so a demo company is ready. Every demo login uses the password `demo1234`.

| Login | Role |
| :--- | :--- |
| `dimas@demo.contract` | Admin |
| `hank@demo.contract` | Project manager |
| `mei@demo.contract` | Inspector |
| `sales@taipeiconcrete.demo` | Supplier, Taipei Ready-Mix Concrete |
| `sales@formosasteel.demo` | Supplier, Formosa Steel & Rebar |
| `sales@banqiaotimber.demo` | Supplier, Banqiao Timber & Formwork |

Taipei Ready-Mix has an open RFQ waiting for its answer, so you can show a supplier quoting and staff awarding from start to end. You can also sign up a new company. The first user of a company becomes its admin.

The database listens on port 3307 so it does not clash with a local MySQL. To start over, run `docker compose down -v` and then `docker compose up -d`.

### Run the app in Docker

The `Dockerfile` builds a small production image that runs as a normal user.

```bash
docker build -t contract-app .
docker run -d -p 3000:3000 --env-file .env contract-app
```

Point `DB_HOST` at a database the container can reach, for example the database container's name on a shared Docker network.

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
landed cost = (materials + delivery) x (1 + tax rate)
```

- **Materials** is the unit price times the quantity, added up over every item.
- **Delivery** is the supplier's delivery fee in an RFQ quote. In the direct comparison it is the distance in km times the supplier's rate per km.
- **Tax rate** is set on each project and defaults to 5 percent.

When a quote with several items is awarded, each item becomes its own order. The delivery fee is shared between them by item value, and the last order takes any rounding cent, so the orders always add up to the quote total.

### Recommended quote

Each quote in an RFQ gets a score.

```text
score = 0.60 x (cheapest total / this total)
      + 0.25 x (average rating / 5)
      + 0.15 x (shortest lead time / this lead time)
      - 0.20 if it arrives after the needed-by date
      - 0.20 if the price has expired
```

The highest score is marked "Recommended" with a short reason, such as "Lowest total, fastest delivery and good rating". Staff can still award any supplier.

The average rating is the mean of the on time, quantity and quality scores. A supplier with no ratings counts as 3 out of 5, so new suppliers are neither rewarded nor punished.

The direct comparison on a project uses the older two part score of 70 percent price and 30 percent rating.

### Supplier verdict

| Verdict | Rule |
| :--- | :--- |
| Not enough data | Fewer than 2 rated deliveries. |
| Prefer | Overall score of 4 or more, and at least 70 percent of deliveries on time. |
| Use with care | Overall score between 2.5 and 4, or a good score with too many late deliveries. |
| Avoid | Overall score below 2.5. |

A delivery counts as on time when its on time score is 4 or more. The trend compares the last 5 ratings with the 5 before them.

### Safeguards

- **Companies are separated.** Every query is scoped to the signed in user's company. Opening another company's supplier, project or RFQ by its number returns "not found".
- **Suppliers see only their own data.** A supplier login can open only the portal. It sees only RFQs it was invited to, and only its own quote.
- **One award per RFQ.** Awarding locks the RFQ row and checks its `version_id`. If two people award at the same time, one wins and the other is told the RFQ changed.
- **Orders are transactions.** Awarding creates every order, marks the winning and losing quotes, and sends notifications in one step. If anything fails, nothing is saved.
- **No double ordering.** A material can be ordered only once per project.
- **Late and blocked quotes are refused.** Quotes after the deadline, after an award, or from a blocked or inactive supplier are rejected.
- **Invite links are safe.** Each link holds 32 random bytes. Only a hash is stored, it works once, and it runs out after 7 days.
- **CSV downloads are safe to open in Excel.** Cells that start like a formula are escaped.
- **Sessions.** Signed, HTTP only, same-site cookies that last 8 hours. Passwords are hashed with scrypt.

## Project structure

```text
.
├── src/
│   ├── app.js              Express setup and route wiring
│   ├── config.js           Reads environment variables
│   ├── db.js               MySQL pool and transaction helper
│   ├── lib/                Pure logic: landed cost, bid scoring, award split, scorecard,
│   │                       insights, form checks, CSV, column matching, invite tokens
│   ├── middleware/         Login, role checks and page rendering helpers
│   ├── routes/             Staff pages, RFQs, supplier portal, invites, notifications
│   └── views/              Handlebars layouts, pages, and partials
├── public/
│   ├── css/                Stylesheets
│   └── js/                 Toasts, animations, live quote total, RFQ form helpers
├── sql/                    schema.sql, seed.sql and demo.sql
├── etl/                    SQL script and PDF for loading the course's sample data files
├── tests/                  Unit tests
├── docs/screenshots/       Images used in this file
├── ERModel.md              Entity relationship diagram
├── Dockerfile              Production image for the web app
└── docker-compose.yml      MySQL for local development
```

The app is a server rendered Express site. Handlebars builds the pages and HTMX swaps small parts of a page, such as a table row, without a full reload. There is no separate API.

## Routes

The public group needs no login. Supplier routes need a supplier login. All other routes need a staff login.

| Area | Routes |
| :--- | :--- |
| Public | `GET /`, `GET/POST /login`, `GET/POST /signup`, `POST /logout`, `GET/POST /join/:token` |
| Notifications | `GET /notifications`, `POST /notifications/read-all`, `GET /notifications/:id` |
| Dashboard | `GET /dashboard` |
| Suppliers | `GET /suppliers`, `GET/POST /suppliers/new`, `GET /suppliers/:id`, `GET/POST /suppliers/:id/edit`, `POST /suppliers/:id/deactivate`, `POST /suppliers/:id/reactivate`, `POST /suppliers/:id/qualification` |
| Supplier catalog | `POST /suppliers/:id/catalog`, `POST /suppliers/:id/catalog/:catalogId`, `POST /suppliers/:id/catalog/:catalogId/delete` |
| Portal access | `GET /suppliers/:id/portal-access`, `POST /suppliers/:id/portal-access/invite`, `POST /suppliers/:id/portal-access/revoke` |
| Import | `GET /suppliers/import`, `POST /suppliers/import/preview`, `POST /suppliers/import` |
| Projects | `GET /projects`, `GET/POST /projects/new`, `GET /projects/:id`, `GET/POST /projects/:id/edit`, `POST /projects/:id/delete` |
| Requirements | `POST /projects/:id/requirements`, `POST` and `DELETE /projects/:id/requirements/:reqId` |
| Compare | `GET /projects/:id/compare`, `POST /projects/:id/distances` |
| Orders | `POST /projects/:id/orders`, `POST /projects/:id/orders/:orderId/deliver` |
| Ratings | `GET/POST /projects/:id/orders/:orderId/rating`, with `/new`, `/edit`, and `/delete` |
| RFQs | `GET /rfqs`, `GET /rfqs/new`, `GET /rfqs/new/suppliers`, `GET /rfqs/new/extra-row`, `POST /rfqs`, `GET /rfqs/:id`, `GET /rfqs/:id/bids.csv` |
| RFQ actions | `POST /rfqs/:id/award`, `/cancel`, `/due`, `/invites`, `/manual-quote` |
| Insights | `GET /insights` |
| Supplier portal | `GET /portal`, `GET/POST /portal/profile`, `GET /portal/orders` |
| Supplier shelf | `GET/POST /portal/catalog`, `POST /portal/catalog/:id`, `POST /portal/catalog/:id/toggle`, `POST /portal/catalog/:id/delete` |
| Supplier RFQs | `GET /portal/rfqs`, `GET /portal/rfqs/:rfqId`, `POST /portal/rfqs/:rfqId/quote`, `/withdraw`, `/decline` |

## Database

MySQL 8.4 with the schema in 3NF. The full diagram, with built and planned tables marked, is in [ERModel.md](ERModel.md).

| Table | Status | Holds |
| :--- | :--- | :--- |
| `organizations` | Built | One row per company. |
| `users` | Built | Staff and supplier accounts. Supplier logins point to their supplier. |
| `suppliers` | Built | Supplier profiles with license, contact details, status, and qualification. |
| `categories`, `master_materials` | Built | The standard list of goods and services, such as Rebar 12mm in tons or Crane rental per day. |
| `supplier_catalogs` | Built | Each supplier's shelf, with price, capacity, delivery rate, lead time, minimum order, note, and whether it is listed. |
| `projects`, `project_requirements` | Built | Projects and the materials each one needs. |
| `project_supplier_distances` | Built | Distance from each supplier to each project. |
| `rfqs`, `rfq_items` | Built | Requests for quotes and the items in each one. |
| `rfq_invites` | Built | Which suppliers were invited, and whether they viewed, quoted, or declined. |
| `quotes`, `quote_lines` | Built | One quote per supplier per RFQ, with a price for each item, a delivery fee, and a lead time. |
| `orders` | Built | Purchase orders, linked to the winning quote when they came from an RFQ. |
| `ratings` | Built | One rating per order, for on time, quantity, and quality. |
| `supplier_invites` | Built | Hashed one-time invite links for supplier logins. |
| `notifications` | Built | In-app messages for each user. |
| `supplier_notes`, `price_history` | Built | Notes on a supplier and past purchases. The ETL script and demo data fill both. Insights uses price history for the price trend. |
| `delivery_proofs`, `supplier_status_history`, `column_mappings`, `audit_logs` | Planned | Not in the schema yet. |

Two views keep the comparison queries simple. `v_supplier_ratings` averages ratings per supplier. `v_supplier_rankings` joins active, non blocked suppliers, their listed shelf items, and those averages.

## Scope and status

| Tag | Meaning |
| :--- | :--- |
| 🟢 **Built** | In the app today. |
| 🔵 **Planned** | Planned for later. |

| Feature | Status |
| :--- | :--- |
| Supplier directory with create, edit, deactivate | 🟢 Built |
| CSV import with suggested column matching | 🟢 Built |
| Projects with material requirements | 🟢 Built |
| Direct landed cost comparison with four sort options | 🟢 Built |
| Supplier portal with invite links and a shelf of goods and services | 🟢 Built |
| RFQs with supplier preselection by qualification | 🟢 Built |
| Supplier quotes with revise, withdraw, and decline | 🟢 Built |
| Bid comparison, recommended pick, award, and CSV download | 🟢 Built |
| Orders, delivery, and three part ratings | 🟢 Built |
| Supplier qualification, scorecard, and verdict | 🟢 Built |
| Dashboard attention list and insights page | 🟢 Built |
| In-app notifications | 🟢 Built |
| Company separation and signed in sessions | 🟢 Built |
| Excel file import | 🔵 Planned. Today the import takes CSV only. |
| Remember a column mapping for the next upload | 🔵 Planned |
| Team invites for staff and seat billing | 🔵 Planned. Every staff signup is an admin. |
| Delivery confirmation with photo proof | 🔵 Planned |
| Audit log of every change | 🔵 Planned |
| Safety score as a fourth rating | 🔵 Planned |
| ROI calculator | 🔵 Planned |

Out of scope on purpose: full Kanban or Gantt project management, which other tools already do well.

## Product design

### Page map

```mermaid
graph TD
A[Homepage] --> B(Login)
A --> C(Sign Up)
A --> J(Join by invite link)
B --> D(Dashboard)
B --> P(Supplier Portal)
D --> D1(Supplier Directory)
D --> D2(Projects)
D --> D3(RFQs)
D --> D4(Insights)
D --> N(Notifications)
D1 --> D1a(Import Spreadsheet)
D1 --> D1b(Supplier Profile and Scorecard)
D1b --> D1c(Portal Access and Invites)
D2 --> D2a(New Project)
D2 --> D2b(Project Detail)
D2b --> D2b1(Material Requirements)
D2b --> D2b2(Direct Comparison)
D2b --> D2b3(Rate Delivery)
D3 --> D3a(New RFQ)
D3 --> D3b(RFQ Detail and Bid Comparison)
J --> P
P --> P1(My Shelf)
P --> P2(RFQ Inbox)
P2 --> P2a(Answer RFQ)
P --> P3(Orders and Ratings)
P --> P4(Company Profile)
P --> N
```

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
        UC12(("Create RFQ and<br/>Invite Suppliers"))
        UC13(("Submit Quote"))
        UC14(("Award RFQ"))
        UC5(("Compare and Rank<br/>Suppliers"))
        UC9(("Place Order"))
        UC6(("Rate Supplier<br/>After Delivery"))
        UC10(("Confirm Delivery<br/>with Photo"))
        UC1(("Manage Supplier<br/>Directory"))
        UC2(("Manage Shelf<br/>and Pricing"))
        UC7(("View Vendor<br/>Scorecard"))
        UC8(("Qualify or Block<br/>Supplier"))
        UC11(("Import Supplier<br/>Spreadsheet"))
        UC15(("Invite Supplier<br/>to Portal"))
    end

    subgraph ActorsMS[" "]
        direction TB
        MS["Material or Service<br/>Supplier"]
    end

    classDef built fill:#dcfce7,stroke:#16a34a,stroke-width:2px
    classDef planned fill:#dbeafe,stroke:#2563eb,stroke-width:2px,stroke-dasharray:5 5
    class UC1,UC2,UC3,UC4,UC5,UC6,UC7,UC8,UC9,UC11,UC12,UC13,UC14,UC15 built
    class UC10 planned

    GCPM --> UC3
    GCPM --> UC4
    GCPM --> UC12
    GCPM --> UC14
    GCPM --> UC5
    GCPM --> UC9
    GCPM --> UC6
    GCPM --> UC10
    GCAdmin --> UC1
    GCAdmin --> UC8
    GCAdmin --> UC11
    GCAdmin --> UC15
    GCExec --> UC7
    MS --> UC2
    MS --> UC13

    UC12 -. includes .-> UC8
    UC14 -. includes .-> UC5
    UC14 -. includes .-> UC9
    UC5 -. includes .-> UC7
    UC6 -. extends .-> UC7
    UC10 -. extends .-> UC6
    UC11 -. includes .-> UC1
    UC15 -. includes .-> UC2
```

Green circles are built and blue dashed circles are planned.

| Use case | Actor | Status |
| :--- | :--- | :--- |
| Manage supplier directory | GC Admin | 🟢 Built |
| Import supplier spreadsheet | GC Admin | 🟢 Built |
| Qualify or block supplier | GC Admin | 🟢 Built |
| Invite supplier to the portal | GC Admin | 🟢 Built |
| Manage shelf and pricing | Supplier | 🟢 Built |
| Submit quote | Supplier | 🟢 Built |
| Create or manage project | GC Project Manager | 🟢 Built |
| Define material requirements | GC Project Manager | 🟢 Built |
| Create RFQ and invite suppliers | GC Project Manager | 🟢 Built |
| Compare and rank suppliers | GC Project Manager | 🟢 Built |
| Award RFQ | GC Project Manager | 🟢 Built |
| Place order | GC Project Manager | 🟢 Built |
| Rate supplier after delivery | GC Project Manager | 🟢 Built |
| View vendor scorecard | GC Executive | 🟢 Built |
| Confirm delivery with photo | GC Project Manager | 🔵 Planned |

### User stories

- **Supplier.** I want to put my goods and services on a shelf with price, lead time and minimum order, so contractors see accurate offers. *Built.*
- **Project manager.** I want to send one RFQ to my preferred and qualified suppliers, so I stop chasing prices by phone. *Built.*
- **Supplier.** I want to answer an RFQ from my own portal and revise it before the deadline, so my best price is the one that counts. *Built.*
- **Project manager.** I want to see every quote by landed cost, arrival date and track record, so I can pick the winner with confidence. *Built.*
- **Project manager.** I want to rate suppliers on punctuality, quantity and quality after each delivery, so my team knows who to prefer and who to avoid. *Built.*
- **Executive or admin.** I want to add teammates to our company account with per-seat billing, so a growing procurement team can work together. *Planned.*
- **Executive or admin.** I want an audit log, so I can see who changed an order or a rating. *Planned.*

### Planned business model

- Companies subscribe as one organization with a set number of seats, for example 3 on a Starter plan and 10 on a Growth plan, with a fee per extra seat.
- Roles: Admin for billing, invites, and audit logs. Project Manager for RFQs, awards, and orders. Field Inspector for delivery photos and ratings.
- Proof of delivery photos would back each rating with the quantity that really arrived.
- Flat monthly pricing of 199 dollars for Starter and 499 dollars for Growth, with an ROI calculator to show the saving from catching one pricing error.

## Team

| Name | Student ID |
| :--- | :--- |
| Dimas Dermawan | M11402825 |
| 陳韋翰 (Hank Chen) | M11505112 |
