
-- Migration 001: Create RFQ and quotation workflow
-- MySQL 8.4
-- This migration only creates new tables.

USE contract;

-- 1. RFQ main records
CREATE TABLE rfqs (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  project_id INT UNSIGNED NOT NULL,
  created_by_user_id INT UNSIGNED NOT NULL,
  title VARCHAR(160) NOT NULL,
  description TEXT NULL,
  visibility ENUM('public', 'invited') NOT NULL DEFAULT 'public',
  status ENUM('draft', 'open', 'closed', 'awarded', 'cancelled')
    NOT NULL DEFAULT 'draft',
  deadline DATETIME NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_rfqs_project
    FOREIGN KEY (project_id) REFERENCES projects (id),
  CONSTRAINT fk_rfqs_user
    FOREIGN KEY (created_by_user_id) REFERENCES users (id),
  INDEX idx_rfqs_project_status (project_id, status),
  INDEX idx_rfqs_visibility_status (visibility, status),
  INDEX idx_rfqs_deadline (deadline)
);

-- 2. Materials and quantities requested by an RFQ
CREATE TABLE rfq_items (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  rfq_id INT UNSIGNED NOT NULL,
  material_id INT UNSIGNED NOT NULL,
  quantity DECIMAL(14, 2) NOT NULL CHECK (quantity > 0),
  notes VARCHAR(500) NULL,
  CONSTRAINT fk_rfq_items_rfq
    FOREIGN KEY (rfq_id) REFERENCES rfqs (id) ON DELETE CASCADE,
  CONSTRAINT fk_rfq_items_material
    FOREIGN KEY (material_id) REFERENCES master_materials (id),
  CONSTRAINT uq_rfq_items_pair UNIQUE (rfq_id, material_id),
  UNIQUE KEY uq_rfq_items_id_rfq (id, rfq_id)
);

-- 3. Suppliers invited to private or public RFQs
CREATE TABLE rfq_invitations (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  rfq_id INT UNSIGNED NOT NULL,
  supplier_id INT UNSIGNED NOT NULL,
  invited_by_user_id INT UNSIGNED NOT NULL,
  status ENUM('invited', 'viewed', 'declined')
    NOT NULL DEFAULT 'invited',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_rfq_invitations_rfq
    FOREIGN KEY (rfq_id) REFERENCES rfqs (id) ON DELETE CASCADE,
  CONSTRAINT fk_rfq_invitations_supplier
    FOREIGN KEY (supplier_id) REFERENCES suppliers (id),
  CONSTRAINT fk_rfq_invitations_user
    FOREIGN KEY (invited_by_user_id) REFERENCES users (id),
  CONSTRAINT uq_rfq_invitations_pair UNIQUE (rfq_id, supplier_id)
);

-- 4. Supplier quotations
CREATE TABLE quotations (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  rfq_id INT UNSIGNED NOT NULL,
  supplier_id INT UNSIGNED NOT NULL,
  submitted_by_user_id INT UNSIGNED NOT NULL,
  status ENUM('submitted', 'withdrawn')
    NOT NULL DEFAULT 'submitted',
  delivery_days SMALLINT UNSIGNED NULL,
  notes TEXT NULL,
  submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_quotations_rfq
    FOREIGN KEY (rfq_id) REFERENCES rfqs (id) ON DELETE CASCADE,
  CONSTRAINT fk_quotations_supplier
    FOREIGN KEY (supplier_id) REFERENCES suppliers (id),
  CONSTRAINT fk_quotations_user
    FOREIGN KEY (submitted_by_user_id) REFERENCES users (id),
  CONSTRAINT uq_quotations_supplier UNIQUE (rfq_id, supplier_id),
  UNIQUE KEY uq_quotations_id_rfq (id, rfq_id),
  INDEX idx_quotations_rfq_status (rfq_id, status)
);

-- 5. Quoted prices and delivery rates.
-- Values are snapshots and do not change when supplier catalog prices change.
CREATE TABLE quotation_items (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  quotation_id INT UNSIGNED NOT NULL,
  rfq_id INT UNSIGNED NOT NULL,
  rfq_item_id INT UNSIGNED NOT NULL,
  catalog_id INT UNSIGNED NOT NULL,
  unit_price DECIMAL(12, 2) NOT NULL CHECK (unit_price >= 0),
  offered_quantity DECIMAL(14, 2) NOT NULL CHECK (offered_quantity > 0),
  delivery_rate_km DECIMAL(10, 2) NOT NULL CHECK (delivery_rate_km >= 0),
  notes VARCHAR(500) NULL,
  CONSTRAINT fk_quotation_items_quotation
    FOREIGN KEY (quotation_id, rfq_id)
    REFERENCES quotations (id, rfq_id) ON DELETE CASCADE,
  CONSTRAINT fk_quotation_items_rfq_item
    FOREIGN KEY (rfq_item_id, rfq_id)
    REFERENCES rfq_items (id, rfq_id) ON DELETE CASCADE,
  CONSTRAINT fk_quotation_items_catalog
    FOREIGN KEY (catalog_id) REFERENCES supplier_catalogs (id),
  CONSTRAINT uq_quotation_items_pair
    UNIQUE (quotation_id, rfq_item_id),
  INDEX idx_quotation_items_rfq (rfq_id)
);

-- 6. One winning quotation per RFQ
CREATE TABLE rfq_awards (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  rfq_id INT UNSIGNED NOT NULL,
  quotation_id INT UNSIGNED NOT NULL,
  awarded_by_user_id INT UNSIGNED NOT NULL,
  awarded_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  notes VARCHAR(500) NULL,
  CONSTRAINT fk_rfq_awards_rfq
    FOREIGN KEY (rfq_id) REFERENCES rfqs (id),
  CONSTRAINT fk_rfq_awards_quotation
    FOREIGN KEY (quotation_id, rfq_id)
    REFERENCES quotations (id, rfq_id),
  CONSTRAINT fk_rfq_awards_user
    FOREIGN KEY (awarded_by_user_id) REFERENCES users (id),
  CONSTRAINT uq_rfq_awards_rfq UNIQUE (rfq_id),
  UNIQUE KEY uq_rfq_awards_quotation (quotation_id)
);

-- 7. Link awarded quotation items to existing orders
CREATE TABLE rfq_award_orders (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  award_id INT UNSIGNED NOT NULL,
  quotation_item_id INT UNSIGNED NOT NULL,
  order_id INT UNSIGNED NOT NULL,
  CONSTRAINT fk_rfq_award_orders_award
    FOREIGN KEY (award_id) REFERENCES rfq_awards (id),
  CONSTRAINT fk_rfq_award_orders_item
    FOREIGN KEY (quotation_item_id) REFERENCES quotation_items (id),
  CONSTRAINT fk_rfq_award_orders_order
    FOREIGN KEY (order_id) REFERENCES orders (id),
  CONSTRAINT uq_rfq_award_orders_item UNIQUE (quotation_item_id),
  CONSTRAINT uq_rfq_award_orders_order UNIQUE (order_id)
);
