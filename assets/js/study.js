/*
 * Study corner (study.php): the part viewer.
 *
 * Clicking a card (or its name, with the keyboard) opens that part in the middle
 * of the screen. The viewer grows out of the card, shows the part as a big 3D model
 * (assets/js/items3d.js turns the picture into one) that can be dragged to turn,
 * zoomed with the wheel, a pinch or the buttons, set spinning, and put back; and
 * its notes beside it, with Previous and Next to go through every part. It closes
 * with the X, the Close button, Esc or a click outside, shrinking back into the
 * card of the part shown last. Without WebGL it shows the big flat picture.
 */
(function () {
  var cfg = window.BITSY || {};
  var items = cfg.study || [];
  var B = window.Bitsy || {};
  var I = window.BitsyIcons;
  var esc = B.esc || function (s) { return String(s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var html = document.documentElement;

  // the flat pictures (kept when there is no 3D)
  document.querySelectorAll('[data-icon]').forEach(function (el) { el.innerHTML = I.svg(el.dataset.icon); });

  var dlg = document.getElementById('viewer');
  if (!dlg || !items.length || typeof dlg.showModal !== 'function') return;
  var host = document.getElementById('viewer-host');
  var spinBtn = dlg.querySelector('[data-spin]');
  var zoomIn = dlg.querySelector('[data-zoom="0.8"]');
  var zoomOut = dlg.querySelector('[data-zoom="1.25"]');
  var info = dlg.querySelector('.viewer-info');
  var cur = 0, pic = null, closing = false;

  function cardAt(i) { return document.querySelector('.study-card[data-index="' + i + '"]'); }
  function send(name, detail) { if (pic) pic.dispatchEvent(new CustomEvent(name, { detail: detail })); }
  function setSpin(on, quiet) {
    spinBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    if (!quiet) send('item3d:spin', on);
  }

  // shows part i: a new picture each time, which items3d.js turns into a model
  function fill(i, dir) {
    cur = (i + items.length) % items.length;
    var it = items[cur];
    var p = document.createElement('div');
    p.className = 'viewer-pic' + (dir ? (dir > 0 ? ' from-right' : ' from-left') : '');
    if (it.img) {
      p.innerHTML = '<img class="ico" src="' + esc(it.img) + '" alt="">';
    } else {
      p.innerHTML = '<span class="ico">' + I.svg(it.icon) + '</span>';
      p.setAttribute('data-item3d', it.slug);
      p.setAttribute('data-item3d-icon', it.icon);
      p.setAttribute('data-3d-mode', 'live');
      p.setAttribute('data-3d-zoom', '');
      p.setAttribute('data-item3d-name', it.name);
    }
    p.addEventListener('item3d:zoomed', function (e) {
      zoomIn.disabled = e.detail.zoom <= e.detail.min + 0.001;
      zoomOut.disabled = e.detail.zoom >= e.detail.max - 0.001;
    });
    host.replaceChildren(p);
    pic = p;
    zoomIn.disabled = zoomOut.disabled = false;
    setSpin(false, true);

    document.getElementById('viewer-group').textContent = it.group;
    document.getElementById('viewer-name').textContent = it.name;
    document.getElementById('viewer-desc').textContent = it.desc;
    var tags = '';
    if (it.cls) tags += '<span class="tag tag-' + esc(it.clsKey) + '">' + esc(it.cls) + '</span>';
    if (it.port) tags += '<span class="tag">' + esc(cfg.plugsInto || '') + ' ' + esc(it.port) + '</span>';
    document.getElementById('viewer-tags').innerHTML = tags;
    document.getElementById('viewer-pos').textContent = String(cfg.posText || ':n / :total').replace(':n', cur + 1).replace(':total', items.length);
    if (dir) { info.classList.remove('is-new'); void info.offsetWidth; info.classList.add('is-new'); }
  }

  // the move between a card's picture and the viewer (grow out of it, shrink back into it)
  function cardMove(card) {
    var to = dlg.getBoundingClientRect();
    var from = card ? (card.querySelector('.learn-pic') || card).getBoundingClientRect() : null;
    if (!from || from.bottom < 0 || from.top > window.innerHeight) return 'translateY(30px) scale(.9)';
    var dx = from.left + from.width / 2 - (to.left + to.width / 2);
    var dy = from.top + from.height / 2 - (to.top + to.height / 2);
    return 'translate(' + Math.round(dx) + 'px,' + Math.round(dy) + 'px) scale(' + Math.max(0.12, from.width / to.width).toFixed(3) + ')';
  }

  function open(i, card) {
    if (dlg.open) return;
    fill(i, 0);
    html.classList.add('has-viewer');
    dlg.showModal();
    if (!REDUCED && dlg.animate) {
      dlg.animate([{ transform: cardMove(card), opacity: 0.15 }, { transform: 'none', opacity: 1 }],
        { duration: 440, easing: 'cubic-bezier(.2,.9,.25,1)' });
    }
  }

  function close() {
    if (!dlg.open || closing) return;
    var card = cardAt(cur);
    // after Previous / Next, go back to the card of the part shown last
    if (card) {
      var r = card.getBoundingClientRect();
      if (r.top < 70 || r.bottom > window.innerHeight) card.scrollIntoView({ block: 'center' });
    }
    if (REDUCED || !dlg.animate) { dlg.close(); return; }
    closing = true;
    var a = dlg.animate([{ transform: 'none', opacity: 1 }, { transform: cardMove(card), opacity: 0 }],
      { duration: 300, easing: 'cubic-bezier(.55,0,.75,.2)' });
    a.onfinish = a.oncancel = function () { closing = false; dlg.close(); };
  }

  // tidy up however the viewer was closed
  dlg.addEventListener('close', function () {
    closing = false;
    host.replaceChildren();
    pic = null;
    html.classList.remove('has-viewer');
    var card = cardAt(cur), b = card && card.querySelector('.study-open');
    if (b) b.focus({ preventScroll: true });
  });
  dlg.addEventListener('cancel', function (e) { e.preventDefault(); close(); });   // Esc: shrink back first

  dlg.addEventListener('click', function (e) {
    if (e.target === dlg) { close(); return; }                                    // a click outside the viewer
    var b = e.target.closest('button');
    if (!b || !dlg.contains(b)) return;
    if (b.hasAttribute('data-close')) close();
    else if (b.dataset.zoom) send('item3d:zoom', +b.dataset.zoom);
    else if (b.hasAttribute('data-spin')) setSpin(b.getAttribute('aria-pressed') !== 'true');
    else if (b.hasAttribute('data-reset')) { setSpin(false, true); send('item3d:reset'); }
    else if (b.dataset.step) fill(cur + (+b.dataset.step), +b.dataset.step);
  });
  dlg.addEventListener('keydown', function (e) {
    if (e.target.tagName === 'CANVAS') return;                                    // the arrow keys turn the model there
    if (e.key === 'ArrowRight') { fill(cur + 1, 1); e.preventDefault(); }
    else if (e.key === 'ArrowLeft') { fill(cur - 1, -1); e.preventDefault(); }
  });

  document.querySelectorAll('.study-card').forEach(function (card) {
    card.addEventListener('click', function () {
      if (window.getSelection && String(window.getSelection()).length > 2) return;   // selecting text to copy it
      open(+card.dataset.index, card);
    });
  });
})();
