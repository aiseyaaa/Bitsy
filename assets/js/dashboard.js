/*
 * Dashboard: the deck of game cards (Identification -> Classification -> Build-a-PC)
 * and the pop-up shown when a learner tries a locked game.
 * Needed for the game order, so keep this file.
 */
(function () {
  'use strict';
  // Translate using the dictionary injected by the page (English stays as-is).
  function T(s) {
    var d = (window.BITSY && window.BITSY.i18n) || {};
    return Object.prototype.hasOwnProperty.call(d, s) ? d[s] : s;
  }
  var dlg = document.getElementById('gate-dialog');
  var cards = Array.prototype.slice.call(document.querySelectorAll('.gcard'));
  if (!cards.length) { return; }

  /* ---------- Locked-game pop-up ---------- */
  var title = document.getElementById('gate-title');
  var text = document.getElementById('gate-text');
  var go = document.getElementById('gate-go');
  var goLabel = go ? go.querySelector('span') : null;

  function openGate(card) {
    if (!dlg) { return; }
    title.textContent = card.getAttribute('data-gate-title') || T('Finish the earlier game first');
    text.textContent = card.getAttribute('data-gate-text') || '';
    goLabel.textContent = card.getAttribute('data-gate-label') || T('Continue');
    go.setAttribute('href', card.getAttribute('data-gate-href') || 'dashboard.php');
    if (typeof dlg.showModal === 'function') {
      if (!dlg.open) { dlg.showModal(); }
    } else {
      dlg.setAttribute('open', '');
    }
    go.focus();
  }
  function closeGate() {
    if (!dlg) { return; }
    if (typeof dlg.close === 'function') { dlg.close(); } else { dlg.removeAttribute('open'); }
  }
  if (dlg) {
    document.getElementById('gate-close').addEventListener('click', closeGate);
    dlg.addEventListener('click', function (e) { if (e.target === dlg) { closeGate(); } });
  }

  /* ---------- Deck (loops: the card you leave goes to the other side) ---------- */
  var n = cards.length;
  var dots = Array.prototype.slice.call(document.querySelectorAll('.dn-dot'));
  var prev = document.querySelector('.dn-arrow[data-dir="-1"]');
  var next = document.querySelector('.dn-arrow[data-dir="1"]');
  var active = 0;
  var lastO = [];
  cards.forEach(function (c, i) {
    if (c.getAttribute('data-pos') === 'front') { active = i; }
    lastO[i] = parseInt(c.style.getPropertyValue('--o'), 10) || 0;
  });

  // Offset of card i from the front card: 0 = front, -1 = left, 1 = right (wraps around).
  function offset(i) {
    var d = (i - active + n) % n;
    return d * 2 > n ? d - n : d;
  }

  function render() {
    cards.forEach(function (c, i) {
      var o = offset(i), ao = Math.abs(o);
      // A card that jumps from one side to the other slides behind the others.
      var z = Math.abs(o - lastO[i]) > 1 ? 7 : 10 - ao;
      lastO[i] = o;
      c.style.setProperty('--o', o);
      c.style.setProperty('--ao', ao);
      c.style.setProperty('--z', z);
      c.setAttribute('data-pos', o === 0 ? 'front' : (o < 0 ? 'left' : 'right'));
      c.setAttribute('tabindex', o === 0 ? '-1' : '0');
      var content = c.querySelector('.gc-content');
      if (content) {
        if (o === 0) { content.removeAttribute('inert'); } else { content.setAttribute('inert', ''); }
      }
    });
    dots.forEach(function (d, i) { d.classList.toggle('is-active', i === active); });
  }

  // Go to card i (0-based, wraps around). A locked card opens the pop-up instead.
  function goTo(i) {
    i = ((i % n) + n) % n;
    if (i === active) { return; }
    var card = cards[i];
    if (card.hasAttribute('data-gate-title')) { openGate(card); return; }
    active = i;
    render();
  }

  cards.forEach(function (c, i) {
    c.addEventListener('click', function (e) {
      if (c.getAttribute('data-pos') === 'front') { return; }   // links on the front card work normally
      e.preventDefault();
      goTo(i);
    });
    c.addEventListener('keydown', function (e) {
      if ((e.key === 'Enter' || e.key === ' ') && c.getAttribute('data-pos') !== 'front') { e.preventDefault(); goTo(i); }
    });
  });
  // Buttons that carry data-go="<game number>" (card gate buttons and the dots).
  document.querySelectorAll('[data-go]').forEach(function (b) {
    b.addEventListener('click', function (e) {
      e.stopPropagation();   // do not let the card's own click handler undo this
      goTo(parseInt(b.getAttribute('data-go'), 10) - 1);
    });
  });
  if (prev) { prev.addEventListener('click', function () { goTo(active - 1); }); }
  if (next) { next.addEventListener('click', function () { goTo(active + 1); }); }

  document.addEventListener('keydown', function (e) {
    if (dlg && dlg.open) { return; }
    var t = e.target && e.target.tagName;
    if (t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT') { return; }
    if (e.key === 'ArrowLeft') { goTo(active - 1); }
    if (e.key === 'ArrowRight') { goTo(active + 1); }
  });

  // Swipe on touch screens.
  var stage = document.querySelector('.deck-stage');
  var sx = null;
  if (stage) {
    stage.addEventListener('touchstart', function (e) { sx = e.changedTouches[0].clientX; }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      if (sx === null) { return; }
      var dx = e.changedTouches[0].clientX - sx;
      sx = null;
      if (Math.abs(dx) > 55) { goTo(active + (dx < 0 ? 1 : -1)); }
    }, { passive: true });
  }
  render();
})();
