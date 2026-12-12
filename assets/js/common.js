/*
 * Shared helpers for all Bitsy games: DOM helpers, shuffling, sending the
 * level result to the server, and the progress report shown after a level.
 */
(function () {
  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === 'class') n.className = v;
        else if (k === 'html') n.innerHTML = v;
        else if (k === 'text') n.textContent = v;
        else if (k.slice(0, 2) === 'on' && typeof v === 'function') n.addEventListener(k.slice(2), v);
        else n.setAttribute(k, v === true ? '' : v);
      });
    }
    (children || []).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return n;
  }

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /*
   * Translate a string using the dictionary the page put in window.BITSY.i18n
   * (English is empty, so English text comes back unchanged). :name tokens are
   * filled after the lookup, e.g. T('Hi :name', { name: 'Sam' }).
   */
  function T(s, vars) {
    var d = (window.BITSY && window.BITSY.i18n) || {};
    var out = Object.prototype.hasOwnProperty.call(d, s) ? d[s] : s;
    if (vars) {
      Object.keys(vars).forEach(function (k) { out = out.split(':' + k).join(vars[k]); });
    }
    return out;
  }

  function submit(payload) {
    var cfg = window.BITSY;
    payload.game = cfg.game;
    payload.level = cfg.level;
    return fetch(cfg.submitUrl, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': cfg.csrf },
      body: JSON.stringify(payload)
    }).then(function (r) {
      return r.json().catch(function () { return { error: T('The server sent an unexpected answer.') }; })
        .then(function (data) { if (!r.ok || data.error) throw new Error(data.error || T('Could not save your score.')); return data; });
    });
  }

  function starsFor(score) {
    var n = score >= 90 ? 3 : (score >= window.BITSY.passMark ? 2 : 1);
    var s = '';
    for (var i = 1; i <= 3; i++) {
      s += '<svg width="34" height="34" viewBox="0 0 24 24" class="' + (i <= n ? 'on' : 'off') + '"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z"/></svg>';
    }
    return '<div class="stars big drop-stars">' + s + '</div>';
  }

  function fmt(n) { return (Math.round(n * 10) / 10).toString(); }

  /* Progress report after a level. */
  function showReport(rep, extraHtml) {
    var cfg = window.BITSY;
    var msg = rep.passed
      ? (rep.score === 100 ? T('Perfect! You got everything right.') : T('Great job! You passed this level.'))
      : T('Good try! Score :mark% or more to pass. Every try helps you learn.', { mark: rep.passMark });
    var gainLine;
    if (rep.gain === null || rep.gain === undefined) {
      gainLine = rep.baseline >= 100
        ? T('You already scored 100% on this part of the knowledge check.')
        : T('Play more to see your improvement.');
    } else {
      gainLine = T('Your improvement in :game:', { game: esc(cfg.gameName) }) + ' <b class="gain ' + (rep.gain >= 0 ? 'up' : 'down') + '">' + esc(rep.gainText) + '</b>';
    }
    var nextBtn = '';
    if (rep.nextLevel && rep.nextUnlocked) {
      nextBtn = '<a class="btn btn-lg" href="' + cfg.playUrl + '?game=' + cfg.game + '&level=' + rep.nextLevel + '">' + T('Next level →') + '</a>';
    }
    var badges = '';
    if (rep.newBadges && rep.newBadges.length) {
      badges = '<div class="rep-badges"><h3>' + T(rep.newBadges.length > 1 ? 'New badges' : 'New badge') + '!</h3><ul>' +
        rep.newBadges.map(function (b) {
          return '<li>' + b.svg + '<div><b>' + esc(b.name) + '</b><span>' + esc(b.desc) + '</span></div></li>';
        }).join('') + '</ul></div>';
    }
    var html =
      '<div class="modal-card report-card" role="dialog" aria-modal="true" aria-labelledby="rep-title">' +
        '<p class="eyebrow">' + esc(cfg.gameName) + ' · ' + esc(cfg.levelName) + ' · ' + T('Progress report') + '</p>' +
        '<h2 id="rep-title" class="rep-score-pop">' + rep.score + '%</h2>' +
        starsFor(rep.score) +
        '<p class="rep-msg">' + msg + '</p>' +
        (rep.justUnlocked ? '<p class="rep-unlock">' + T('New level open: :level!', { level: T(['', 'Easy', 'Medium', 'Hard'][rep.nextLevel]) }) + '</p>' : '') +
        '<dl class="rep-stats">' +
          '<div><dt>' + T('Correct') + '</dt><dd>' + T(':correct of :total', { correct: rep.correct, total: rep.total }) + '</dd></div>' +
          '<div><dt>' + T('Best on this level') + '</dt><dd>' + rep.best + '%</dd></div>' +
          '<div><dt>' + T('Starting score') + '</dt><dd>' + (rep.baseline === null ? '–' : rep.baseline + '%') + '</dd></div>' +
          '<div><dt>' + T('Current game score') + '</dt><dd>' + (rep.current === null ? '–' : fmt(rep.current) + '%') + '</dd></div>' +
        '</dl>' +
        '<p class="rep-gain">' + gainLine + '</p>' +
        '<p class="formula small">' + T('Improvement = (current − starting) ÷ (100 − starting)') + '</p>' +
        (extraHtml || '') +
        badges +
        '<div class="row-actions">' +
          nextBtn +
          '<a class="btn btn-lg btn-ghost" href="' + cfg.playUrl + '?game=' + cfg.game + '&level=' + cfg.level + '">' + T('Play again') + '</a>' +
          '<a class="btn btn-lg btn-ghost" href="' + (rep.allPlayed ? cfg.reportUrl : cfg.dashboardUrl) + '">' + T(rep.allPlayed ? 'See final report' : 'My games') + '</a>' +
        '</div>' +
      '</div>';
    var overlay = el('div', { class: 'modal', html: html });
    document.body.appendChild(overlay);
    var first = overlay.querySelector('.btn');
    if (first) first.focus();
    /* Paper falling behind the report; a perfect score gets extra. */
    confetti(rep.score === 100 ? 130 : 70);
    if (rep.newBadges && rep.newBadges.length) {
      setTimeout(function () { showBadgePopup(rep.newBadges); }, 450);
    }
  }

  function showError(err, retry) {
    var overlay = el('div', { class: 'modal' }, [
      el('div', { class: 'modal-card', role: 'alertdialog' }, [
        el('h2', { text: T('Your score was not saved') }),
        el('p', { text: err && err.message ? err.message : String(err) }),
        el('div', { class: 'row-actions' }, [
          el('button', { class: 'btn btn-lg', type: 'button', text: T('Try again'), onclick: function () { overlay.remove(); retry(); } }),
          el('a', { class: 'btn btn-lg btn-ghost', href: window.BITSY.dashboardUrl, text: T('My games') })
        ])
      ])
    ]);
    document.body.appendChild(overlay);
  }

  /* Submit, then show the report (with a retry if saving fails). */
  function finishLevel(payload, extraHtml) {
    var go = function () {
      submit(payload).then(function (rep) { showReport(rep, extraHtml); }).catch(function (e) { showError(e, go); });
    };
    go();
  }

  /*
   * Drag-and-drop that works with a mouse, a touch screen or a pen.
   * A short tap is left to the normal click handler (tap a card, then tap a box).
   *
   * opts.targets : CSS selector of drop targets; a hovered target gets 'is-over'.
   * opts.onDrop  : onDrop(targetElement, clientX, clientY) when released over a target.
   *
   * Optional hooks let a game with no DOM targets (the 3D game, where slots live
   * in the scene) reuse all of this instead of writing its own pointer handling:
   * opts.canStart  : () => boolean, guard checked on pointerdown (skips the drag only).
   * opts.threshold : px of travel before a drag starts (default 10).
   * opts.targetAt  : (x, y) => target, custom target resolver; disables 'is-over'.
   * opts.onStart   : () => void, once when the drag begins.
   * opts.onMove    : (x, y) => void, while dragging (replaces hover tracking).
   * opts.onEnd     : (point) => void, always at the end; point is [x,y] or null.
   */
  /* A copied element has blank canvases: draw the 3D pictures into the copy too. */
  function copyCanvases(from, to) {
    var a = from.querySelectorAll('canvas'), b = to.querySelectorAll('canvas');
    for (var i = 0; i < a.length && i < b.length; i++) {
      try { b[i].getContext('2d').drawImage(a[i], 0, 0); } catch (err) { /* leave it blank */ }
    }
  }

  /*
   * An item's picture. assets/js/items3d.js turns it into a 3D model the learner can
   * turn, when the part has one (an uploaded photo stays a photo). mode:
   * 'live' drag to turn, 'turn' drag to turn inside a button, 'card' turns while
   * the mouse is over it, 'still' does not move. named: say the part's name to
   * screen readers (not in a question that asks for the name).
   */
  function pic(tag, cls, item, mode, named) {
    var a = { class: cls, html: window.BitsyIcons.forItem(item) };
    if (item && !item.image && mode) {
      a['data-item3d'] = item.slug || '';
      a['data-item3d-icon'] = item.icon || '';
      a['data-3d-mode'] = mode;
      if (named) a['data-item3d-name'] = item.name;
    }
    return el(tag, a);
  }

  function draggable(node, opts) {
    var pid = null, sx = 0, sy = 0, dragging = false, ghost = null, rect = null, over = null, suppress = false;
    var custom = typeof opts.targetAt === 'function';
    var threshold = opts.threshold || 10;
    function targetAt(x, y) {
      if (custom) return opts.targetAt(x, y);
      var hit = document.elementFromPoint(x, y);
      return hit ? hit.closest(opts.targets) : null;
    }
    function setOver(t) {
      if (custom || over === t) return;
      if (over) over.classList.remove('is-over');
      over = t;
      if (over) over.classList.add('is-over');
    }
    function end(e, cancelled) {
      if (pid === null || e.pointerId !== pid) return;
      pid = null;
      if (dragging) {
        suppress = true;
        if (ghost) ghost.remove();
        ghost = null;
        node.classList.remove('is-dragging');
        document.body.classList.remove('is-dragging-part');
        var pt = cancelled ? null : [e.clientX, e.clientY];
        var t = pt ? targetAt(e.clientX, e.clientY) : null;
        setOver(null);
        if (opts.onEnd) opts.onEnd(pt);
        if (t && opts.onDrop) opts.onDrop(t, e.clientX, e.clientY);
      }
      dragging = false;
    }
    node.addEventListener('click', function (e) {
      if (suppress) { suppress = false; e.stopImmediatePropagation(); e.preventDefault(); }
    }, true);
    node.addEventListener('pointerdown', function (e) {
      if (node.disabled || node.classList.contains('is-done') || (e.pointerType === 'mouse' && e.button !== 0)) return;
      if (opts.canStart && !opts.canStart()) return;
      if (e.pointerType === 'mouse') e.preventDefault();   // stop text selection while dragging
      pid = e.pointerId; sx = e.clientX; sy = e.clientY; dragging = false;
      try { node.setPointerCapture(pid); } catch (err) { /* ignore */ }
    });
    node.addEventListener('pointermove', function (e) {
      if (pid === null || e.pointerId !== pid) return;
      if (!dragging && Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > threshold) {
        dragging = true;
        rect = node.getBoundingClientRect();
        ghost = node.cloneNode(true);
        ghost.classList.add('drag-ghost');
        copyCanvases(node, ghost);
        ghost.style.width = rect.width + 'px';
        document.body.appendChild(ghost);
        document.body.classList.add('is-dragging-part');
        node.classList.add('is-dragging');
        if (opts.onStart) opts.onStart();
      }
      if (dragging) {
        ghost.style.left = (e.clientX - rect.width / 2) + 'px';
        ghost.style.top = (e.clientY - rect.height / 2) + 'px';
        if (opts.onMove) opts.onMove(e.clientX, e.clientY);
        else setOver(targetAt(e.clientX, e.clientY));
      }
    });
    node.addEventListener('pointerup', function (e) { end(e, false); });
    node.addEventListener('pointercancel', function (e) { end(e, true); });
  }

  /* =====================================================================
   * Juice: the streak pop-up, sparkles, confetti and answer feedback.
   * Everything here is decorative, so it is skipped for people who ask
   * for reduced motion, and nothing can block a click or an answer.
   * =================================================================== */
  var reduce = false;
  try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* old browser */ }

  /* ---------- Streak: kept across levels while the tab stays open ---------- */
  var STREAK_KEY = 'bitsy_streak';

  function streakGet() {
    try { return parseInt(sessionStorage.getItem(STREAK_KEY) || '0', 10) || 0; } catch (e) { return 0; }
  }
  function streakSet(n) {
    try { sessionStorage.setItem(STREAK_KEY, String(n)); } catch (e) { /* private mode: just ignore */ }
  }
  /* 3 -> "On a roll!", 5 -> "Hot streak!", then every 5 (10, 15, 20 ...). */
  function streakMilestone(n) {
    return n === 3 || n === 5 || (n >= 10 && n % 5 === 0);
  }
  function streakMessage(n) {
    if (n === 3) return { title: '3 in a row!', sub: 'On a roll!' };
    if (n === 5) return { title: 'Hot streak!', sub: '5 in a row!' };
    return { title: 'Unstoppable!', sub: n + ' in a row!' };
  }

  var FLAME = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">' +
    '<path d="M12 2c.4 2.4 2.1 3.6 3.4 5.2A7 7 0 1 1 5 12c0-1.7.7-3 1.6-4 .2 1.1.8 1.9 1.5 2.3C8 8.6 8.6 5 12 2z"/></svg>';

  function showStreak(n) {
    if (reduce) return;
    var old = document.getElementById('bitsy-streak');
    if (old) old.remove();
    var m = streakMessage(n);
    var wrap = el('div', { class: 'streak-pop', id: 'bitsy-streak', 'aria-hidden': 'true' }, [
      el('span', { class: 'streak-flame', html: FLAME }),
      el('span', { class: 'streak-txt' }, [el('b', { text: m.title }), el('small', { text: m.sub })])
    ]);
    document.body.appendChild(wrap);
    /* Over the top bar on a computer, just under it on a phone. */
    var tb = document.querySelector('.topbar');
    var h = tb ? Math.round(tb.getBoundingClientRect().height) : 0;
    wrap.style.top = (window.innerWidth > 640 ? 8 : h + 8) + 'px';
    for (var i = 0; i < 6; i++) sparkleAt(wrap);
    setTimeout(function () { wrap.classList.add('is-out'); }, 1600);
    setTimeout(function () { if (wrap.parentNode) wrap.remove(); }, 2100);
  }

  function streakHit() {
    var n = streakGet() + 1;
    streakSet(n);
    if (streakMilestone(n)) showStreak(n);
    return n;
  }
  function streakMiss() { streakSet(0); }

  /* ---------- Small visual helpers ---------- */
  function sparkleAt(around) {
    if (reduce) return;
    var r = around.getBoundingClientRect();
    var s = el('span', { class: 'sparkle' });
    s.style.left = (r.left + Math.random() * r.width) + 'px';
    s.style.top = (r.top + r.height / 2) + 'px';
    s.style.setProperty('--dx', Math.round(Math.random() * 70 - 35) + 'px');
    s.style.setProperty('--dy', Math.round(-24 - Math.random() * 46) + 'px');
    document.body.appendChild(s);
    setTimeout(function () { if (s.parentNode) s.remove(); }, 900);
  }
  function sparkle(node) {
    if (reduce || !node) return;
    for (var i = 0; i < 7; i++) sparkleAt(node);
  }

  function floatPoints(node, pts) {
    if (reduce || !node) return;
    var r = node.getBoundingClientRect();
    var f = el('span', { class: 'pts-float', text: '+' + pts + ' pts' });
    f.style.left = (r.left + r.width / 2) + 'px';
    f.style.top = (r.top + 8) + 'px';
    document.body.appendChild(f);
    setTimeout(function () { if (f.parentNode) f.remove(); }, 1000);
  }

  /* A correct answer: green ring + bounce on the button, sparkles, "+N pts". */
  function celebrate(node, pts) {
    if (reduce || !node) return;
    node.classList.add('is-celebrate');
    setTimeout(function () { node.classList.remove('is-celebrate'); }, 700);
    sparkle(node);
    if (pts) floatPoints(node, pts);
  }
  /* A wrong answer: a small sideways nudge. */
  function nudge(node) {
    if (reduce || !node) return;
    node.classList.add('is-nudge');
    setTimeout(function () { node.classList.remove('is-nudge'); }, 420);
  }
  /* A bigger shake (for example when the Power On test finds problems). */
  function shake(node) {
    if (reduce || !node) return;
    node.classList.add('is-shake');
    setTimeout(function () { node.classList.remove('is-shake'); }, 520);
  }

  function confetti(count) {
    if (reduce) return;
    count = count || 70;
    var colors = ['#ff7a45', '#ffc94a', '#2bb5a0', '#3a7bfd', '#e5484d', '#8b5cf6'];
    for (var i = 0; i < count; i++) {
      var c = el('span', { class: 'confetti' });
      c.style.left = (Math.random() * 100) + 'vw';
      c.style.background = colors[(Math.random() * colors.length) | 0];
      c.style.setProperty('--fall', Math.round(window.innerHeight * (0.85 + Math.random() * 0.5)) + 'px');
      c.style.setProperty('--spin', Math.round(Math.random() * 720 - 360) + 'deg');
      c.style.animationDelay = (Math.random() * 0.4) + 's';
      document.body.appendChild(c);
      (function (node) { setTimeout(function () { if (node.parentNode) node.remove(); }, 3400); })(c);
    }
  }

  /* The teal "Badge unlocked!" pop-up, shown over the level report. */
  function showBadgePopup(badges) {
    if (!badges || !badges.length) return;
    var pop = el('div', { class: 'badge-pop', role: 'status' }, [
      el('span', { class: 'badge-pop-ico', html: badges[0].svg }),
      el('span', {}, [
        el('b', { text: 'Badge unlocked!' }),
        el('small', { text: badges.map(function (b) { return b.name; }).join(', ') })
      ])
    ]);
    document.body.appendChild(pop);
    confetti(90);
    setTimeout(function () { pop.classList.add('is-out'); }, 2600);
    setTimeout(function () { if (pop.parentNode) pop.remove(); }, 3100);
  }

  window.Bitsy = {
    el: el, shuffle: shuffle, esc: esc, submit: submit, finishLevel: finishLevel,
    showReport: showReport, draggable: draggable, pic: pic, T: T,
    streak: { hit: streakHit, miss: streakMiss, count: streakGet },
    celebrate: celebrate, nudge: nudge, shake: shake, sparkle: sparkle, confetti: confetti
  };
})();
