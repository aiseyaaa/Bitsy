/*
 * Bitsy arcade effects: number count-up and a soft 3D tilt on the world cards.
 * Optional. Delete this file and its <script> tag in includes/header.php to remove it.
 */
(function () {
  'use strict';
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
