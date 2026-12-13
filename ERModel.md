# Contract ER Model

Data model for Contract in Third Normal Form (3NF).

## How to read this model

- 🟢 **Built** entities and attributes are in `sql/schema.sql` today.
- 🔵 **Planned** entities and attributes come later. In the diagram they are tagged `FULL`, and their entity boxes are blue with a dashed border.
- Every built entity has a green border.

```mermaid
erDiagram
    ORGANIZATIONS {
        int id PK
        string company_name
        string plan_tier
        int max_seats
    }
    USERS {
        int id PK
        int org_id FK
        int supplier_id FK "nullable, for supplier logins"
        string email UK
        string name
        string password_hash
        string role
        string seat_status
    }
    CATEGORIES {
        int id PK
        string name UK
    }
    MASTER_MATERIALS {
        int id PK
        int category_id FK
        string standard_name UK
        string unit
        string kind "good or service"
        string material_code UK "FULL, id in the source data"
        decimal market_price_avg "FULL"
        decimal market_price_stdev "FULL"
        int market_sample_cnt "FULL"
    }
    SUPPLIERS {
        int id PK
        int org_id FK
        string company_name
        string license_no
        string trade_name "FULL"
        string phone "FULL"
        string email "FULL"
        string address "FULL"
        string description "FULL"
        string status "active or inactive"
        string qualification "unvetted, qualified, preferred, blocked"
    }
    SUPPLIER_CATALOGS {
        int id PK
        int supplier_id FK
        int material_id FK
        decimal unit_price
        decimal capacity
        decimal delivery_rate_km
        int lead_time_days
        decimal min_order_qty
        string note
        boolean is_listed "hidden items stay out of RFQs and rankings"
        datetime updated_at
    }
    PROJECTS {
        int id PK
        int org_id FK
        int created_by_user_id FK
        string name
        string location
        decimal tax_rate
    }
    PROJECT_REQUIREMENTS {
        int id PK
        int project_id FK
        int material_id FK
        decimal required_quantity
    }
    PROJECT_SUPPLIER_DISTANCES {
        int project_id PK, FK
        int supplier_id PK, FK
        decimal distance_km
    }
    ORDERS {
        int id PK
        int project_id FK
        int supplier_id FK
        int material_id FK
        int catalog_id FK "nullable, direct orders"
        int quote_id FK "nullable, orders from an RFQ"
        int placed_by_user_id FK
        decimal quantity
        decimal total_landed_cost "price snapshot at order time"
        string status
        int version_id "optimistic lock"
    }
    RATINGS {
        int id PK
        int order_id FK, UK
        int created_by_user_id FK
        int punctuality_score
        int quantity_score
        int quality_score
        string comment
        int safety_score "FULL"
    }
    RFQS {
        int id PK
        int org_id FK
        int project_id FK
        int created_by_user_id FK
        string title
        string notes
        datetime due_at
        date needed_by
        string status "open, awarded, cancelled"
        int awarded_quote_id FK
        int version_id "optimistic lock"
    }
    RFQ_ITEMS {
        int id PK
        int rfq_id FK
        int material_id FK
        decimal quantity
    }
    RFQ_INVITES {
        int rfq_id PK, FK
        int supplier_id PK, FK
        string status "invited, viewed, quoted, declined"
        string decline_reason
        datetime invited_at
        datetime viewed_at
    }
    QUOTES {
        int id PK
        int rfq_id FK
        int supplier_id FK
        int submitted_by_user_id FK
        decimal delivery_fee
        int lead_time_days
        date valid_until
        string note
        string status "submitted, withdrawn, awarded, lost"
        int revision
    }
    QUOTE_LINES {
        int id PK
        int quote_id FK
        int rfq_item_id FK
        decimal unit_price
    }
    SUPPLIER_INVITES {
        int id PK
        int supplier_id FK
        int created_by_user_id FK
        string token_hash UK "sha256, the link itself is never stored"
        datetime expires_at
        datetime used_at
    }
    NOTIFICATIONS {
        int id PK
        int user_id FK
        string message
        string link
        datetime read_at
    }
    AUDIT_LOGS {
        int id PK
        int org_id FK
        int user_id FK
        string action_type
        string entity_type
        int entity_id
        json changes_json
        string ip_address
        datetime logged_at
    }
    DELIVERY_PROOFS {
        int id PK
        int order_id FK, UK
        int uploaded_by_user_id FK
        string photo_url
        decimal delivered_quantity
    }
    SUPPLIER_STATUS_HISTORY {
        int id PK
        int supplier_id FK
        int changed_by_user_id FK
        string status "flagged, probation, blacklisted"
        string reason
        datetime changed_at
    }
    SUPPLIER_NOTES {
        int id PK
        int supplier_id FK
        string note
    }
    PRICE_HISTORY {
        int id PK
        int supplier_id FK
        int material_id FK
        decimal quantity
        decimal unit_price
        decimal discount_pct
        decimal total_price
        date transacted_on
        string note
    }
    COLUMN_MAPPINGS {
        int id PK
        int org_id FK
        string source_header
        string target_field
    }

    ORGANIZATIONS ||--o{ USERS : "has seats"
    ORGANIZATIONS ||--o{ SUPPLIERS : "keeps directory"
    ORGANIZATIONS ||--o{ PROJECTS : owns
    USERS ||--o{ PROJECTS : creates
    SUPPLIERS |o--o{ USERS : "supplier login"
    CATEGORIES ||--o{ MASTER_MATERIALS : groups
    SUPPLIERS ||--o{ SUPPLIER_CATALOGS : lists
    MASTER_MATERIALS ||--o{ SUPPLIER_CATALOGS : "is quoted in"
    PROJECTS ||--o{ PROJECT_REQUIREMENTS : needs
    MASTER_MATERIALS ||--o{ PROJECT_REQUIREMENTS : "is required in"
    PROJECTS ||--o{ PROJECT_SUPPLIER_DISTANCES : measures
    SUPPLIERS ||--o{ PROJECT_SUPPLIER_DISTANCES : "is measured for"
    PROJECTS ||--o{ ORDERS : places
    SUPPLIERS ||--o{ ORDERS : fulfills
    SUPPLIER_CATALOGS ||--o{ ORDERS : "is bought from"
    USERS ||--o{ ORDERS : places
    ORGANIZATIONS ||--o{ RFQS : runs
    PROJECTS ||--o{ RFQS : "asks prices for"
    USERS ||--o{ RFQS : creates
    RFQS ||--|{ RFQ_ITEMS : lists
    MASTER_MATERIALS ||--o{ RFQ_ITEMS : "is requested in"
    RFQS ||--o{ RFQ_INVITES : invites
    SUPPLIERS ||--o{ RFQ_INVITES : "is invited to"
    RFQS ||--o{ QUOTES : receives
    SUPPLIERS ||--o{ QUOTES : submits
    USERS ||--o{ QUOTES : enters
    QUOTES ||--|{ QUOTE_LINES : prices
    RFQ_ITEMS ||--o{ QUOTE_LINES : "is priced in"
    RFQS |o--o| QUOTES : awards
    QUOTES ||--o{ ORDERS : "becomes"
    MASTER_MATERIALS ||--o{ ORDERS : "is ordered in"
    SUPPLIERS ||--o{ SUPPLIER_INVITES : "is invited by"
    USERS ||--o{ SUPPLIER_INVITES : creates
    USERS ||--o{ NOTIFICATIONS : receives
    ORDERS ||--o| RATINGS : "is rated by"
    USERS ||--o{ RATINGS : writes
    ORGANIZATIONS ||--o{ AUDIT_LOGS : records
    USERS ||--o{ AUDIT_LOGS : performs
    ORDERS ||--o| DELIVERY_PROOFS : "is proven by"
    SUPPLIERS ||--o{ SUPPLIER_STATUS_HISTORY : "has status changes"
    ORGANIZATIONS ||--o{ COLUMN_MAPPINGS : remembers
    SUPPLIERS ||--o{ SUPPLIER_NOTES : "has notes"
    SUPPLIERS ||--o{ PRICE_HISTORY : "sold in"
    MASTER_MATERIALS ||--o{ PRICE_HISTORY : "was priced in"

    classDef mvp stroke:#16a34a,stroke-width:3px
    classDef full stroke:#2563eb,stroke-width:2px,stroke-dasharray:5 5
    class ORGANIZATIONS,USERS,CATEGORIES,MASTER_MATERIALS,SUPPLIERS,SUPPLIER_CATALOGS,PROJECTS,PROJECT_REQUIREMENTS,PROJECT_SUPPLIER_DISTANCES,ORDERS,RATINGS,RFQS,RFQ_ITEMS,RFQ_INVITES,QUOTES,QUOTE_LINES,SUPPLIER_INVITES,NOTIFICATIONS,SUPPLIER_NOTES,PRICE_HISTORY mvp
    class AUDIT_LOGS,DELIVERY_PROOFS,SUPPLIER_STATUS_HISTORY,COLUMN_MAPPINGS full
```

## Entities

| Entity | Scope | Purpose |
| :--- | :--- | :--- |
| `organizations` | 🟢 Built | One row per contractor company. All data below belongs to one organization. |
| `users` | 🟢 Built | People with a seat. Role is `admin`, `pm`, `inspector`, `executive` or `supplier`. |
| `categories` | 🟢 Built | Groups of materials, for example Concrete, Steel, Timber. |
| `master_materials` | 🟢 Built | The standard list of goods and services, so every supplier quotes the same names. `kind` tells a good from a service. |
| `suppliers` | 🟢 Built | The supplier directory of one organization. Deactivate instead of delete. `qualification` marks preferred, qualified, not checked yet, or blocked. |
| `supplier_catalogs` | 🟢 Built | The supplier's shelf. One row per supplier and material: price, capacity, delivery rate per km, lead time, minimum order, note, and whether it is listed. |
| `projects` | 🟢 Built | A construction job of one organization, with a tax rate. |
| `project_requirements` | 🟢 Built | Which materials a project needs and how much. |
| `project_supplier_distances` | 🟢 Built | Distance from a supplier to a project. Needed for the landed cost. |
| `rfqs` | 🟢 Built | A request for quotes for one project, with a deadline, a needed-by date, and a `version_id` so only one award can win. |
| `rfq_items` | 🟢 Built | The materials and quantities in an RFQ. |
| `rfq_invites` | 🟢 Built | Which suppliers were invited, and whether they viewed, quoted, or declined. |
| `quotes` | 🟢 Built | One quote per supplier per RFQ, with delivery fee, lead time, expiry date, and revision count. |
| `quote_lines` | 🟢 Built | The unit price a quote gives for each RFQ item. |
| `orders` | 🟢 Built | A purchase order. Keeps a price snapshot and a `version_id` for optimistic locking. Points to the quote it came from, or to a shelf row for direct orders. |
| `ratings` | 🟢 Built | One rating per order, for on time, quantity, and quality. |
| `supplier_invites` | 🟢 Built | One-time links that let a supplier create a portal login. Only a hash of the link is kept. |
| `notifications` | 🟢 Built | In-app messages for one user, with a link to the page they are about. |
| `audit_logs` | 🔵 Planned | Who changed what and when. |
| `delivery_proofs` | 🔵 Planned | Delivery photo and the quantity that really arrived. |
| `supplier_status_history` | 🔵 Planned | Flag, probation and blacklist changes with the reason. |
| `column_mappings` | 🔵 Planned | Remembers how a contractor mapped spreadsheet columns last time. |
| `supplier_notes` | 🟢 Built | One short note per row about a supplier, such as "Licensed and insured". |
| `price_history` | 🟢 Built | Past purchases with quantity, price, discount and date. Used to check new quotes against real prices. |

Planned or source data attributes on built entities:

- `ratings.safety_score` (the fourth rating score).
- `suppliers.trade_name`, `phone`, `email`, `address` and `description` (contact details and profile text).
- `master_materials.material_code` (the id in the source data), `market_price_avg`, `market_price_stdev` and `market_sample_cnt` (market price statistics).

## Relationships and cardinality

| Relationship | Cardinality | Business rule |
| :--- | :--- | :--- |
| organization to users | 1 to many | A seat belongs to one company. The number of active users cannot pass `max_seats`. |
| organization to suppliers | 1 to many | Every company keeps its own private directory. Prices never leak across companies. |
| supplier to user | 0 or 1 to many | A supplier can have login accounts. A normal contractor user has none. |
| category to material | 1 to many | Every material sits in exactly one category. |
| supplier to catalog | 1 to many | A supplier lists many materials. |
| supplier to notes | 1 to many | A note belongs to one supplier. The same note is stored once per supplier. |
| supplier and material to price history | 1 to many each | Every past purchase belongs to one supplier and one material. |
| material to catalog | 1 to many | Many suppliers quote the same material. A supplier quotes a material only once (unique pair). |
| project to requirements | 1 to many | A material appears only once per project (unique pair). |
| project and supplier to distance | many to many | One distance for each project and supplier pair. |
| project to RFQs | 1 to many | An RFQ asks prices for one project. A project can run many RFQs. |
| RFQ to items | 1 to 1 or many | An RFQ has at least one item. A material appears once per RFQ (unique pair). |
| RFQ and supplier to invite | many to many | One invite row for each RFQ and supplier pair. |
| RFQ to quotes | 1 to many | A supplier sends at most one quote per RFQ (unique pair). Revisions update the same row. |
| quote to lines | 1 to 1 or many | One price for each RFQ item (unique pair). |
| RFQ to awarded quote | 0 or 1 to 0 or 1 | An awarded RFQ points to exactly one winning quote. |
| quote to orders | 1 to many | An awarded quote becomes one order per item. |
| catalog to order | 1 to many | A direct order points to one shelf row. Many orders can use the same row. |
| supplier to invite links | 1 to many | A link works once and expires after 7 days. |
| user to notifications | 1 to many | A notification belongs to one user. |
| order to rating | 1 to 0 or 1 | An order gets at most one rating, and only after delivery. |
| order to delivery proof | 1 to 0 or 1 | One proof per order. |

## Why this is 3NF

- **1NF:** Every column holds one plain value. Lists such as "materials a supplier sells" live in `supplier_catalogs` rows, not in a column.
- **2NF:** Tables with a two part key hold only facts about the whole key. `project_supplier_distances` holds only `distance_km`. The unique pairs in `supplier_catalogs` and `project_requirements` use a single `id` key, so no part of a key leaks facts.
- **3NF:** No column depends on another non key column.
  - `suppliers.rating_score` was removed. The average rating is calculated from `ratings` by the view `v_supplier_rankings`.
  - `organizations.active_seats` was removed. It is a count of `users`.
  - `master_materials` holds the category as `category_id`, not as a name.
  - `supplier_notes` is its own table. The source data kept up to four notes in one text column separated by semicolons, which breaks first normal form.
  - `quotes` stores no total. The total is worked out from `quote_lines`, the delivery fee, and the project tax rate, so it can never disagree with the lines.
  - `orders.total_landed_cost` is kept on purpose as a snapshot of the price at order time. It must not change when a supplier later edits a price.
