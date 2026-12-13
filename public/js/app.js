(function () {
  var TOAST_MS = 6000;
  var LEAVE_MS = 300;
  var COUNT_MS = 900;
  var MAX_STAGGER = 12;
  var REVEAL_THRESHOLD = 0.1;
  var STAGGER_GROUPS = [
    ['.kpi-grid', '.kpi'],
    ['.how', '.how-card'],
    ['.steps', '.step'],
    ['.bar-list', '.bar-row'],
    ['.notice-list', 'li'],
    ['.fact-strip', '.fact'],
    ['.lifecycle', '.life-step'],
    ['.verdict-grid', '.verdict-card'],
    ['tbody', 'tr']
  ];
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function getToastStack() {
    var stack = document.getElementById('toasts');
    if (stack) return stack;
    stack = document.createElement('div');
    stack.id = 'toasts';
    stack.className = 'toast-stack';
    document.body.appendChild(stack);
    return stack;
  }

  function dismissToast(toast) {
    if (toast.classList.contains('is-leaving')) return;
    toast.classList.add('is-leaving');
    setTimeout(function () { toast.remove(); }, reduceMotion ? 0 : LEAVE_MS);
  }

  function initToasts(root) {
    var stack = getToastStack();
    root.querySelectorAll('.toast-msg:not([data-ready])').forEach(function (toast) {
      var holder = toast.parentElement;
      toast.dataset.ready = '1';
      if (holder !== stack) {
        stack.appendChild(toast);
        if (holder && holder.classList.contains('toast-stack') && !holder.children.length) holder.remove();
      }
      toast.querySelector('.toast-close').addEventListener('click', function () { dismissToast(toast); });
      setTimeout(function () { dismissToast(toast); }, TOAST_MS);
    });
  }

  function initStagger(root) {
    STAGGER_GROUPS.forEach(function (group) {
      root.querySelectorAll(group[0]).forEach(function (parent) {
        Array.prototype.filter.call(parent.children, function (el) { return el.matches(group[1]); })
          .forEach(function (el, idx) { el.style.setProperty('--i', Math.min(idx, MAX_STAGGER)); });
      });
    });
    var panels = {};
    root.querySelectorAll('.panel').forEach(function (panel) {
      var parent = panel.parentElement;
      var key = parent.dataset.panelKey || (parent.dataset.panelKey = String(Math.random()));
      panels[key] = (panels[key] || 0) + 1;
      panel.style.setProperty('--i', Math.min(panels[key] - 1, MAX_STAGGER));
    });
  }

  function formatCount(value, decimals) {
    return value.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  }

  function countUp(el) {
    var target = parseFloat(el.dataset.count);
    var finalText = el.textContent;
    if (isNaN(target) || reduceMotion) return;
    var decimals = (el.dataset.count.split('.')[1] || '').length;
    var prefix = el.dataset.prefix || '';
    var suffix = el.dataset.suffix || '';
    var start = performance.now();
    function tick(now) {
      var t = Math.min((now - start) / COUNT_MS, 1);
      var eased = 1 - Math.pow(1 - t, 3);
      el.textContent = t < 1 ? prefix + formatCount(target * eased, decimals) + suffix : finalText;
      if (t < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function initCounts(root) {
    root.querySelectorAll('[data-count]:not([data-counted])').forEach(function (el) {
      el.dataset.counted = '1';
      countUp(el);
    });
  }

  function initReveal(root) {
    var items = root.querySelectorAll('.reveal:not(.is-visible)');
    if (reduceMotion || !items.length || !('IntersectionObserver' in window)) return;
    document.documentElement.classList.add('js-reveal');
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: REVEAL_THRESHOLD });
    items.forEach(function (el) { observer.observe(el); });
  }

  function init(root) {
    initToasts(root);
    initStagger(root);
    initCounts(root);
    initReveal(root);
  }

  if (window.htmx) window.htmx.config.globalViewTransitions = !reduceMotion;
  init(document);
  document.body.addEventListener('htmx:afterSettle', function (evt) { init(evt.target || document); });
})();
