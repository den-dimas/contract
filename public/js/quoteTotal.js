(function () {
  var CENTS = 100;
  var form = document.getElementById('quote-form');
  var out = document.getElementById('quote-total');
  if (!form || !out) return;
  function round(value) {
    return Math.round(value * CENTS) / CENTS;
  }
  function update() {
    var sum = 0;
    form.querySelectorAll('input[data-qty]').forEach(function (input) {
      sum += round((parseFloat(input.value) || 0) * parseFloat(input.dataset.qty));
    });
    sum = round(sum + (parseFloat(form.elements.deliveryFee.value) || 0));
    out.textContent = sum.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  form.addEventListener('input', update);
  update();
})();
