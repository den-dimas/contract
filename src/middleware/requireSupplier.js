function requireSupplier(req, res, next) {
  if (!req.user) {
    return res.redirect('/login');
  }

  if (req.user.role !== 'supplier' || !req.user.supplier_id) {
    return res.status(403).page('error', {
      title: 'Access denied',
      message: 'This page is only available to supplier accounts.',
    });
  }

  next();
}

module.exports = { requireSupplier };
