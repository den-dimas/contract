
const express = require('express');
const { query } = require('../db');

const router = express.Router();

// Display the logged-in supplier's product catalog
router.get('/', async (req, res) => {
  const products = await query(
    `SELECT
       sc.id,
       sc.material_id,
       mm.standard_name,
       mm.unit,
       c.name AS category_name,
       sc.unit_price,
       sc.capacity,
       sc.delivery_rate_km
     FROM supplier_catalogs sc
     JOIN master_materials mm ON mm.id = sc.material_id
     JOIN categories c ON c.id = mm.category_id
     WHERE sc.supplier_id = ?
     ORDER BY c.name, mm.standard_name`,
    [req.user.supplier_id],
  );

  res.page('supplierPortal/products', {
    title: 'Product Catalog',
    products,
  });
});

// Display the add product form
router.get('/new', async (req, res) => {
  const materials = await query(
    `SELECT
       mm.id,
       mm.standard_name,
       mm.unit,
       c.name AS category_name
     FROM master_materials mm
     JOIN categories c ON c.id = mm.category_id
     ORDER BY c.name, mm.standard_name`,
  );

  res.page('supplierPortal/productForm', {
    title: 'Add Product',
    materials,
  });
});

// Save a new product
router.post('/', async (req, res) => {
  const materialId = Number(req.body.material_id);
  const unitPrice = Number(req.body.unit_price);
  const capacity = Number(req.body.capacity);
  const deliveryRate = Number(req.body.delivery_rate_km);

  if (
    !Number.isInteger(materialId) ||
    materialId <= 0 ||
    !Number.isFinite(unitPrice) ||
    unitPrice < 0 ||
    !Number.isFinite(capacity) ||
    capacity < 0 ||
    !Number.isFinite(deliveryRate) ||
    deliveryRate < 0
  ) {
    return res.status(400).page('error', {
      title: 'Invalid product information',
      message: 'Please enter valid product details.',
    });
  }

  const materials = await query(
    'SELECT id FROM master_materials WHERE id = ?',
    [materialId],
  );

  if (!materials.length) {
    return res.status(400).page('error', {
      title: 'Invalid product',
      message: 'The selected product does not exist.',
    });
  }

  const existing = await query(
    `SELECT id
     FROM supplier_catalogs
     WHERE supplier_id = ? AND material_id = ?`,
    [req.user.supplier_id, materialId],
  );

  if (existing.length) {
    return res.status(409).page('error', {
      title: 'Product already exists',
      message: 'This product is already in your catalog.',
    });
  }

  await query(
    `INSERT INTO supplier_catalogs
       (supplier_id, material_id, unit_price, capacity, delivery_rate_km)
     VALUES (?, ?, ?, ?, ?)`,
    [
      req.user.supplier_id,
      materialId,
      unitPrice,
      capacity,
      deliveryRate,
    ],
  );

  res.redirect('/supplier-portal/products');
});

// Display the edit product form
router.get('/:id/edit', async (req, res) => {
  const productId = Number(req.params.id);

  if (!Number.isInteger(productId) || productId <= 0) {
    return res.status(400).page('error', {
      title: 'Invalid product',
      message: 'Invalid product ID.',
    });
  }

  const rows = await query(
    `SELECT
       sc.id,
       sc.material_id,
       mm.standard_name,
       mm.unit,
       c.name AS category_name,
       sc.unit_price,
       sc.capacity,
       sc.delivery_rate_km
     FROM supplier_catalogs sc
     JOIN master_materials mm ON mm.id = sc.material_id
     JOIN categories c ON c.id = mm.category_id
     WHERE sc.id = ? AND sc.supplier_id = ?`,
    [productId, req.user.supplier_id],
  );

  if (!rows.length) {
    return res.status(404).page('error', {
      title: 'Product not found',
      message: 'This product does not exist or does not belong to your account.',
    });
  }

  res.page('supplierPortal/productEdit', {
    title: 'Edit Product',
    product: rows[0],
  });
});

// Update an existing product
router.post('/:id/edit', async (req, res) => {
  const productId = Number(req.params.id);
  const unitPrice = Number(req.body.unit_price);
  const capacity = Number(req.body.capacity);
  const deliveryRate = Number(req.body.delivery_rate_km);

  if (
    !Number.isInteger(productId) ||
    productId <= 0 ||
    !Number.isFinite(unitPrice) ||
    unitPrice < 0 ||
    !Number.isFinite(capacity) ||
    capacity < 0 ||
    !Number.isFinite(deliveryRate) ||
    deliveryRate < 0
  ) {
    return res.status(400).page('error', {
      title: 'Invalid product information',
      message: 'Please enter valid product details.',
    });
  }

  const result = await query(
    `UPDATE supplier_catalogs
     SET unit_price = ?,
         capacity = ?,
         delivery_rate_km = ?
     WHERE id = ? AND supplier_id = ?`,
    [
      unitPrice,
      capacity,
      deliveryRate,
      productId,
      req.user.supplier_id,
    ],
  );

  if (result.affectedRows === 0) {
    return res.status(404).page('error', {
      title: 'Product not found',
      message: 'This product does not exist or does not belong to your account.',
    });
  }

  res.redirect('/supplier-portal/products');
});

// Delete a product from the logged-in supplier's catalog
router.post('/:id/delete', async (req, res) => {
  const productId = Number(req.params.id);

  if (!Number.isInteger(productId) || productId <= 0) {
    return res.status(400).page('error', {
      title: 'Invalid product',
      message: 'Invalid product ID.',
    });
  }

  const result = await query(
    `DELETE FROM supplier_catalogs
     WHERE id = ? AND supplier_id = ?`,
    [productId, req.user.supplier_id],
  );

  if (result.affectedRows === 0) {
    return res.status(404).page('error', {
      title: 'Product not found',
      message: 'This product does not exist or does not belong to your account.',
    });
  }

  res.redirect('/supplier-portal/products');
});

module.exports = router;
