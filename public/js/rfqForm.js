document.addEventListener('click', function (event) {
  var button = event.target.closest('[data-pick-quals]');
  if (!button) return;
  var quals = button.dataset.pickQuals.split(' ');
  document.querySelectorAll('#supplier-table input[name="supplier_id"]').forEach(function (box) {
    box.checked = quals.indexOf(box.dataset.qual) !== -1;
  });
});
