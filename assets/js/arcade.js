/*
 * Bitsy arcade effects: number count-up and a soft 3D tilt on the world cards.
 * Optional. Delete this file and its <script> tag in includes/header.php to remove it.
 */
(function () {
  'use strict';

  /* ---------- Small behaviours used across pages (always on) ---------- */
  // Auto-submit a form when one of its selects changes (filter and language pickers).
  document.addEventListener('change', function (e) {
    var sel = e.target;
    if (sel && sel.matches && sel.matches('[data-autosubmit]') && sel.form) { sel.form.submit(); }
  });
  // A form marked data-confirm asks before it is sent.
  document.addEventListener('submit', function (e) {
    var msg = e.target && e.target.getAttribute && e.target.getAttribute('data-confirm');
    if (msg && !window.confirm(msg)) { e.preventDefault(); }
  });
  // A link marked data-confirm (for example Log out) asks before it is followed.
  document.addEventListener('click', function (e) {
    var link = e.target && e.target.closest ? e.target.closest('a[data-confirm]') : null;
    if (link && !window.confirm(link.getAttribute('data-confirm'))) { e.preventDefault(); }
  });
  // A button marked data-print opens the print dialog.
  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('[data-print]') : null;
    if (btn) { e.preventDefault(); window.print(); }
  });
  // The eye button on a password box shows or hides what was typed (.pw-wrap > input + .pw-eye).
  document.addEventListener('click', function (e) {
    var btn = e.target && e.target.closest ? e.target.closest('.pw-eye') : null;
    if (!btn) { return; }
    var input = btn.parentNode.querySelector('input');
    if (!input) { return; }
    var show = btn.getAttribute('aria-pressed') !== 'true';
    input.type = show ? 'text' : 'password';
    btn.setAttribute('aria-pressed', show ? 'true' : 'false');
    var label = btn.getAttribute(show ? 'data-hide' : 'data-show');
    btn.setAttribute('aria-label', label);
    btn.title = label;
  });

  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) { return; }

  // Count numbers up from 0 (the final number is already in the HTML, so nothing breaks without JS).
  document.querySelectorAll('[data-count]').forEach(function (el) {
    var to = parseInt(el.getAttribute('data-count'), 10);
    if (!to || isNaN(to)) { return; }
    var start = null, dur = 1100;
    el.textContent = '0';
    function tick(ts) {
      if (start === null) { start = ts; }
      var t = Math.min((ts - start) / dur, 1);
      el.textContent = String(Math.round(to * (1 - Math.pow(1 - t, 3))));
      if (t < 1) { requestAnimationFrame(tick); }
    }
    setTimeout(function () { requestAnimationFrame(tick); }, 250);
  });

  // Gentle tilt and light that follows the pointer (mouse only).
  if (window.matchMedia && !window.matchMedia('(hover: hover) and (pointer: fine)').matches) { return; }
  document.querySelectorAll('.world').forEach(function (card) {
    var raf = 0;
    card.addEventListener('pointermove', function (e) {
      var r = card.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(function () {
        card.style.setProperty('--ry', ((x - 0.5) * 7).toFixed(2) + 'deg');
        card.style.setProperty('--rx', ((0.5 - y) * 6).toFixed(2) + 'deg');
        card.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        card.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      });
    });
    card.addEventListener('pointerleave', function () {
      cancelAnimationFrame(raf);
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
    });
  });
})();
