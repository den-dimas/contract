USE contract;

INSERT INTO categories (name) VALUES
  ('Concrete'), ('Steel'), ('Timber'), ('Aggregate'), ('Masonry'), ('Equipment'), ('Labour');

INSERT INTO master_materials (category_id, standard_name, unit, kind)
SELECT c.id, m.standard_name, m.unit, m.kind
FROM (
  SELECT 'Concrete' AS category, 'Ready-mix concrete C30' AS standard_name, 'm3' AS unit, 'good' AS kind
  UNION ALL SELECT 'Concrete', 'Ready-mix concrete C40', 'm3', 'good'
  UNION ALL SELECT 'Steel', 'Rebar 12mm', 'ton', 'good'
  UNION ALL SELECT 'Steel', 'Structural steel H-beam', 'ton', 'good'
  UNION ALL SELECT 'Timber', 'Formwork plywood 18mm', 'sheet', 'good'
  UNION ALL SELECT 'Aggregate', 'Crushed stone 20mm', 'ton', 'good'
  UNION ALL SELECT 'Aggregate', 'River sand', 'm3', 'good'
  UNION ALL SELECT 'Masonry', 'Red clay brick', 'piece', 'good'
  UNION ALL SELECT 'Masonry', 'Concrete hollow block', 'piece', 'good'
  UNION ALL SELECT 'Steel', 'Wire mesh 6mm', 'sheet', 'good'
  UNION ALL SELECT 'Equipment', 'Mobile crane 50t rental', 'day', 'service'
  UNION ALL SELECT 'Equipment', 'Concrete pump truck', 'day', 'service'
  UNION ALL SELECT 'Equipment', 'Excavator with operator', 'day', 'service'
  UNION ALL SELECT 'Labour', 'Rebar fixing crew', 'ton', 'service'
  UNION ALL SELECT 'Labour', 'Formwork carpentry crew', 'm2', 'service'
) AS m
JOIN categories c ON c.name = m.category;
