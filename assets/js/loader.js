/*
 * The loading screen of a game level (markup: game_loader_html() in includes/ui.php).
 *
 * - A click on a link to a level (play.php) shows it at once, while the browser
 *   waits for the game page. A click that does not leave the page (for example a
 *   card at the side of the dashboard, which only comes to the front) is left alone.
 * - The game page starts with the same screen showing. Bitsy.levelIntro() in
 *   common.js calls BitsyLoader.done() when the level is on screen, and it fades out.
 * - After a few seconds (CSS) it offers "Try again" and a way back; if a script
 *   fails before the level is ready, it offers them at once.
 * - Coming back with the browser's Back button never shows an old loading screen.
 */
(function () {
  'use strict';
  var root = document.getElementById('gload');
  if (!root) return;
  var cfg = {};
  try { cfg = JSON.parse(root.getAttribute('data-cfg') || '{}'); } catch (e) { cfg = {}; }
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var lastHref = '';
  var outTimer = 0;

  function slot(name) { return root.querySelector('[data-gl="' + name + '"]'); }
  function setText(name, text) { var s = slot(name); if (s) s.textContent = text || ''; }

  // the texts for a level link: play.php?game=..&level=..
  function fill(href) {
    var g = 0, lv = 0;
    try {
      var u = new URL(href, location.href);
      g = parseInt(u.searchParams.get('game'), 10) || 0;
      lv = parseInt(u.searchParams.get('level'), 10) || 0;
    } catch (e) { /* keep the generic texts */ }
    var game = cfg.games && cfg.games[g];
    var lvName = cfg.levels && cfg.levels[lv];
    setText('eyebrow', game && lvName ? String(cfg.gameLabel || '').replace('%N%', g) + ' · ' + lvName : '');
    setText('title', game ? game.name + (game.topics && game.topics[lv] ? ': ' + game.topics[lv] : '') : '');
    setText('msg', g === 3 ? cfg.msg3 : cfg.msg);
    setText('slow', cfg.slow);
    var tips = cfg.tips || [];
    if (tips.length) setText('tip', tips[((cfg.seed || 0) + g * 3 + lv) % tips.length]);
    if (game && game.color) root.style.setProperty('--game', game.color);
  }

  function show(href) {
    clearTimeout(outTimer);
    lastHref = href;
    fill(href);
    root.classList.remove('is-out', 'is-error', 'is-boot');
    // a pop-up window (like the dashboard's locked-game one) is drawn above everything: close it
    document.querySelectorAll('dialog[open]').forEach(function (d) { if (d.close) d.close(); });
    root.hidden = false;
    void root.offsetWidth;            // start the fade-in and the "still loading" timer afresh
    root.classList.add('is-on');
  }

  function hideNow() {
    clearTimeout(outTimer);
    root.hidden = true;
    root.classList.remove('is-on', 'is-out', 'is-boot', 'is-error');
  }

  // the level is on screen: fade out
  function done() {
    window.removeEventListener('error', onError);
    if (root.hidden) return;
    if (reduce) { hideNow(); return; }
    root.classList.add('is-out');
    outTimer = setTimeout(hideNow, 280);
  }

  // a script failed before the level was ready: offer "Try again" at once
  function onError() {
    if (root.hidden || !root.classList.contains('is-on')) return;
    root.classList.add('is-error');
    setText('slow', cfg.error);
  }
  if (root.classList.contains('is-boot')) window.addEventListener('error', onError);

  // a click on a link to a level
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a || a.hasAttribute('download') || (a.target && a.target !== '_self')) return;
    var u;
    try { u = new URL(a.href, location.href); } catch (err) { return; }
    if (u.origin !== location.origin || !/\/play\.php$/.test(u.pathname)) return;
    show(u.href);
  });

  // "Try again": open the level again; "Cancel": stay on this page
  var retry = root.querySelector('[data-gl-retry]');
  if (retry) {
    retry.addEventListener('click', function () {
      if (lastHref) location.assign(lastHref); else location.reload();
    });
  }
  var cancel = root.querySelector('[data-gl-cancel]');
  function stop() {
    if (window.stop) window.stop();
    hideNow();
  }
  if (cancel) cancel.addEventListener('click', stop);
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && cancel && !root.hidden) stop();
  });

  // back on this page from the browser's history, where it was left with the screen
  // showing for the next page (a game page that never got ready keeps its own)
  window.addEventListener('pageshow', function (e) {
    if (e.persisted && !root.classList.contains('is-boot')) hideNow();
  });

  window.BitsyLoader = { show: show, done: done, hide: hideNow };
})();
