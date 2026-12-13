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

  /* Progress report after a level: first the short "Level complete!" banner, then the report. */
  function showReport(rep, extraHtml) {
    levelDone(rep, function () { openReport(rep, extraHtml); });
  }

  /*
   * "Level complete!" (or "Level finished" below the pass mark): a band across the
   * middle of the screen with Bitsy hopping beside the words and a few sparkles.
   * It lasts about a second and a half; a click or a key skips it.
   */
  function levelDone(rep, then) {
    var cfg = window.BITSY || {};
    if (reduce) { then(); return; }
    var bot = cfg.mascotUrl ? el('img', { class: 'lvl-done-bot', src: cfg.mascotUrl, alt: '' }) : null;
    var txt = el('b', { class: 'lvl-done-txt', text: rep.passed ? T('Level complete!') : T('Level finished') });
    var band = el('div', { class: 'lvl-done-band' }, [bot, txt]);
    var box = el('div', { class: 'lvl-done' + (rep.passed ? ' is-pass' : ''), 'aria-hidden': 'true' }, [band]);
    var timers = [], over = false;
    function finish() {
      if (over) return;
      over = true;
      timers.forEach(clearTimeout);
      window.removeEventListener('keydown', finish, true);
      if (box.parentNode) box.remove();
      then();
    }
    box.addEventListener('pointerdown', finish);
    window.addEventListener('keydown', finish, true);
    document.body.appendChild(box);
    sfx('complete', rep.passed);
    timers.push(setTimeout(function () { for (var i = 0; i < (rep.passed ? 12 : 6); i++) sparkleAt(txt, 140); }, 260));
    timers.push(setTimeout(function () { box.classList.add('is-out'); }, 1250));
    timers.push(setTimeout(finish, 1550));
  }

  function openReport(rep, extraHtml) {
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
      nextBtn = '<a class="btn btn-lg' + (rep.justUnlocked ? ' is-new' : '') + '" href="' + cfg.playUrl + '?game=' + cfg.game + '&level=' + rep.nextLevel + '">' + T('Next level →') + '</a>';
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
        '<h2 id="rep-title" class="rep-score-pop' + (rep.passed ? ' has-rays' : '') + '">' + rep.score + '%</h2>' +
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
    /* The score counts up from 0 with little ticks, then the stars drop in one by one,
       each with a ding, then the fanfare (or a gentle "try again" tune) and the confetti. */
    var scoreEl = overlay.querySelector('#rep-title');
    var count = reduce ? 0 : Math.round(350 + rep.score * 7);
    var stars = overlay.querySelectorAll('.drop-stars svg');
    var nOn = overlay.querySelectorAll('.drop-stars svg.on').length;
    Array.prototype.forEach.call(stars, function (s, i) {
      if (!reduce) s.style.animationDelay = (count + i * 230) + 'ms';
      if (s.classList.contains('on')) {
        setTimeout(function () {
          sfx('star', i);
          for (var k = 0; k < 5; k++) sparkleAt(s, 140);   // a little burst as the star lands
        }, count + i * 230 + 120);
      }
    });
    if (count) {
      var t0 = performance.now(), lastTick = 0;
      scoreEl.textContent = '0%';
      (function step(now) {
        var p = Math.min(1, ((now || performance.now()) - t0) / count);
        scoreEl.textContent = Math.round(rep.score * (1 - Math.pow(1 - p, 2))) + '%';
        if (now - lastTick > 55 && p < 1) { lastTick = now; sfx('tick'); }
        if (p < 1) requestAnimationFrame(step);
        else scoreEl.classList.add('is-done');
      })();
    }
    var endAt = count + nOn * 230 + 250;
    setTimeout(function () {
      sfx(rep.passed ? 'win' : 'tryagain');
      /* Paper falling behind the report; a perfect score gets extra. */
      confetti(rep.score === 100 ? 130 : 70);
    }, endAt);
    if (rep.newBadges && rep.newBadges.length) {
      setTimeout(function () { showBadgePopup(rep.newBadges); }, endAt + 900);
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
        if (!custom) sfx('pick');   // the 3D game plays its own sounds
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
   * Sound effects. Every sound is made by the browser with the Web Audio API,
   * so there are no sound files to download. The speaker button in the game's
   * title bar turns them off and on, and this browser remembers the choice.
   * A sound can never stop the game: any error is ignored.
   * =================================================================== */
  var SOUND_KEY = 'bitsy_sound';
  var actx = null, master = null;

  function soundOn() {
    try { return localStorage.getItem(SOUND_KEY) !== 'off'; } catch (e) { return true; }
  }
  function setSoundOn(on) {
    try { localStorage.setItem(SOUND_KEY, on ? 'on' : 'off'); } catch (e) { /* private mode: just ignore */ }
  }
  function audio() {
    if (actx) {
      if (actx.state === 'suspended') actx.resume().catch(function () { /* waits for a click */ });
      return actx;
    }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try { actx = new AC(); } catch (e) { return null; }
    master = actx.createGain();
    master.gain.value = 0.32;
    var comp = actx.createDynamicsCompressor();   // keeps sounds that overlap from getting too loud
    master.connect(comp);
    comp.connect(actx.destination);
    return actx;
  }
  /* A browser lets a page start sound only after a click or a key, so wake the sound up then. */
  ['pointerdown', 'keydown'].forEach(function (ev) {
    window.addEventListener(ev, function () { if (actx && actx.state === 'suspended') actx.resume().catch(function () {}); }, true);
  });

  /* One note. f: start pitch (Hz), to: end pitch, d: length (s), at: delay (s), v: volume, lp: muffle above this pitch. */
  function tone(o) {
    var t = actx.currentTime + (o.at || 0);
    var osc = actx.createOscillator(), g = actx.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + o.d);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.v || 0.3, t + (o.a || 0.008));
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.d);
    osc.connect(g);
    if (o.lp) {
      var lp = actx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = o.lp;
      g.connect(lp);
      lp.connect(master);
    } else {
      g.connect(master);
    }
    osc.start(t);
    osc.stop(t + o.d + 0.05);
  }
  /* A burst of hiss, shaped by a filter (whooshes, clicks and the fan of the 3D computer). */
  var noiseBuf = null;
  function noise(o) {
    var t = actx.currentTime + (o.at || 0);
    if (!noiseBuf) {
      noiseBuf = actx.createBuffer(1, actx.sampleRate * 2, actx.sampleRate);
      var data = noiseBuf.getChannelData(0);
      for (var i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    var src = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
    src.buffer = noiseBuf;
    f.type = o.filter || 'bandpass';
    f.frequency.setValueAtTime(o.f || 1000, t);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + o.d);
    f.Q.value = o.q || 1;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.v || 0.2, t + (o.a || 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, t + o.d);
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start(t);
    src.stop(t + o.d + 0.05);
  }
  function hz(n) { return 440 * Math.pow(2, (n - 69) / 12); }   // note number (60 = middle C) to pitch

  var SOUNDS = {
    /* a button or a card is picked */
    tap: function () { tone({ f: 1250, to: 900, d: 0.05, v: 0.14 }); },
    pick: function () { tone({ type: 'triangle', f: 520, to: 820, d: 0.09, v: 0.22 }); },
    /* something lands or clicks into place */
    drop: function () {
      tone({ f: 420, to: 130, d: 0.13, v: 0.42 });
      noise({ f: 2600, d: 0.04, v: 0.1, q: 0.7 });
    },
    unplug: function () {
      tone({ f: 160, to: 520, d: 0.1, v: 0.3 });
      noise({ f: 1800, d: 0.05, v: 0.08 });
    },
    whoosh: function () { noise({ f: 350, to: 2200, d: 0.28, v: 0.12, q: 0.9, a: 0.1 }); },
    /* a right answer: a quick rising chime that climbs higher as the streak grows */
    good: function (streak) {
      var up = Math.min(streak || 0, 6) * 2;
      [72, 76, 79].forEach(function (n, i) { tone({ type: 'triangle', f: hz(n + up), d: 0.22, at: i * 0.065, v: 0.3 }); });
      tone({ f: hz(84 + up), d: 0.45, at: 0.19, v: 0.16 });
    },
    /* a wrong answer: a soft low "bonk", not a harsh buzzer */
    bad: function () {
      tone({ type: 'square', f: 200, to: 132, d: 0.26, v: 0.2, lp: 850 });
      tone({ type: 'square', f: 189, to: 125, d: 0.26, v: 0.14, lp: 850 });
    },
    /* "3 in a row!" and other streak pop-ups */
    streak: function (n) {
      var base = 72 + Math.min(Math.floor((n || 3) / 5), 3) * 2;
      [0, 4, 7, 12].forEach(function (s, i) { tone({ type: 'square', f: hz(base + s), d: 0.12, at: i * 0.07, v: 0.12, lp: 3200 }); });
      tone({ type: 'triangle', f: hz(base + 16), d: 0.5, at: 0.28, v: 0.22 });
    },
    /* level start: "Ready?" and "Go!" */
    ready: function () { tone({ type: 'square', f: hz(69), d: 0.14, v: 0.12, lp: 2600 }); },
    go: function () {
      tone({ type: 'square', f: hz(81), d: 0.42, v: 0.13, lp: 3200 });
      tone({ type: 'triangle', f: hz(76), d: 0.42, v: 0.16 });
      noise({ f: 500, to: 3000, d: 0.35, v: 0.07, a: 0.05 });
    },
    /* the score counting up, and each star in the report */
    tick: function () { tone({ f: 1900, d: 0.025, v: 0.06 }); },
    star: function (i) {
      tone({ type: 'triangle', f: hz(76 + (i || 0) * 4), d: 0.4, v: 0.3 });
      tone({ f: hz(88 + (i || 0) * 4), d: 0.3, v: 0.1, at: 0.02 });
    },
    /* end of a level: a fanfare after a pass, a gentle "try again" tune otherwise */
    win: function () {
      [[60, 0], [64, 0.11], [67, 0.22]].forEach(function (p) { tone({ type: 'square', f: hz(p[0] + 12), d: 0.16, at: p[1], v: 0.12, lp: 3000 }); });
      [72, 76, 79].forEach(function (n) { tone({ type: 'triangle', f: hz(n + 12), d: 0.9, at: 0.34, v: 0.15, a: 0.02 }); });
      tone({ type: 'square', f: hz(72), d: 0.9, at: 0.34, v: 0.08, lp: 1800 });
    },
    tryagain: function () {
      tone({ type: 'triangle', f: hz(67), d: 0.22, v: 0.25 });
      tone({ type: 'triangle', f: hz(64), d: 0.22, at: 0.18, v: 0.25 });
      tone({ type: 'triangle', f: hz(65), d: 0.5, at: 0.36, v: 0.22 });
    },
    /* "Level complete!": a whoosh and a quick climb of sparkly notes (just a soft chime below the pass mark) */
    complete: function (passed) {
      noise({ f: 400, to: 2600, d: 0.32, v: 0.1, q: 0.8, a: 0.08 });
      if (passed) {
        [76, 79, 84, 88, 91].forEach(function (n, i) { tone({ type: 'triangle', f: hz(n), d: 0.2, at: 0.12 + i * 0.055, v: 0.16 }); });
        tone({ f: hz(96), d: 0.5, at: 0.4, v: 0.1 });
      } else {
        tone({ type: 'triangle', f: hz(72), d: 0.35, at: 0.12, v: 0.18 });
        tone({ type: 'triangle', f: hz(76), d: 0.4, at: 0.24, v: 0.14 });
      }
    },
    badge: function () {
      [84, 88, 91, 96, 91, 96, 100].forEach(function (n, i) { tone({ type: 'triangle', f: hz(n), d: 0.18, at: i * 0.05, v: 0.13 }); });
    },
    /* Game 3: the computer's fan spins up, then one short beep, like a real PC that passed its start-up check */
    powerUp: function () {
      tone({ type: 'sawtooth', f: 45, to: 190, d: 1.4, v: 0.07, a: 0.3, lp: 500 });
      noise({ f: 250, to: 1500, d: 1.5, v: 0.07, q: 1.4, a: 0.4 });
      tone({ type: 'square', f: 1000, d: 0.16, at: 1.5, v: 0.1, lp: 4000 });
    },
    /* Game 3: a relay click and three short beeps, like a PC reporting a problem */
    powerFail: function () {
      noise({ f: 1200, d: 0.03, v: 0.15 });
      [0.12, 0.34, 0.56].forEach(function (at) { tone({ type: 'square', f: 880, d: 0.12, at: at, v: 0.1, lp: 3500 }); });
    }
  };

  function sfx(name, arg) {
    if (!SOUNDS[name] || !soundOn() || !audio()) return;
    try { SOUNDS[name](arg); } catch (e) { /* a sound must never break the game */ }
  }

  /* The speaker button, at the right end of the game's title bar. */
  var SPEAKER = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M4 9.5h3.5L12 5v14l-4.5-4.5H4z" fill="currentColor" stroke-width="1.6"/>';
  var WAVES = '<path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18.2 6.5a7.5 7.5 0 0 1 0 11"/></svg>';
  var MUTED = '<path d="M16 9.5l5 5M21 9.5l-5 5"/></svg>';
  function soundButton() {
    var head = document.querySelector('.play-head');
    if (!head || head.querySelector('.snd-btn')) return;
    var b = el('button', { type: 'button', class: 'snd-btn', 'aria-label': T('Sound effects'), title: T('Sound effects') });
    function paint() {
      var on = soundOn();
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.classList.toggle('is-off', !on);
      b.innerHTML = SPEAKER + (on ? WAVES : MUTED);
    }
    b.addEventListener('click', function () {
      setSoundOn(!soundOn());
      paint();
      sfx('tap');
    });
    paint();
    head.appendChild(b);
  }

  /* =====================================================================
   * Juice: the streak pop-up, sparkles, confetti and answer feedback.
   * Everything you see here is decorative, so it is skipped for people who
   * ask for reduced motion (the sounds still play unless they are turned
   * off), and nothing can block a click or an answer.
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
    if (n === 3) return { title: T('3 in a row!'), sub: T('On a roll!') };
    if (n === 5) return { title: T('Hot streak!'), sub: T('5 in a row!') };
    return { title: T('Unstoppable!'), sub: T(':n in a row!', { n: n }) };
  }

  var FLAME = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">' +
    '<path d="M12 2c.4 2.4 2.1 3.6 3.4 5.2A7 7 0 1 1 5 12c0-1.7.7-3 1.6-4 .2 1.1.8 1.9 1.5 2.3C8 8.6 8.6 5 12 2z"/></svg>';

  function showStreak(n) {
    setTimeout(function () { sfx('streak', n); }, 230);   // just after the "right answer" chime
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
    hudCombo(n, false);
    return n;
  }
  function streakMiss() {
    var was = streakGet();
    streakSet(0);
    hudCombo(0, was >= 2);
  }

  /* ---------- The game's score bar: a combo flame and points that count up ----------
   * A game puts B.hud() into its progress bar. The flame shows how many right
   * answers in a row (from 2), grows hotter as the streak gets longer, and
   * breaks apart on a miss. The points add up the "+N pts" of each answer. */
  var hud = null;
  function hudMake() {
    if (hud) return hud.wrap;
    hud = { pts: 0, shown: 0, raf: 0 };
    hud.comboN = el('b', { text: '' });
    hud.combo = el('span', { class: 'sh-combo', 'aria-hidden': 'true' }, [el('span', { class: 'sh-flame', html: FLAME }), hud.comboN]);
    hud.ptsN = el('b', { class: 'sh-pts-n', text: '0' });
    hud.ptsBox = el('span', { class: 'sh-pts' }, [hud.ptsN, el('small', { text: T('pts') })]);
    hud.wrap = el('span', { class: 'score-hud' }, [hud.combo, hud.ptsBox]);
    hudCombo(streakGet(), false);
    return hud.wrap;
  }
  function hudCombo(n, broke) {
    if (!hud) return;
    var c = hud.combo;
    c.classList.remove('is-bump', 'is-break');
    if (n >= 2) {
      hud.comboN.textContent = '×' + n;
      c.classList.add('is-on');
      c.classList.toggle('is-hot', n >= 5);
      c.classList.toggle('is-blaze', n >= 10);
      void c.offsetWidth;   // restart the bump animation
      if (!reduce) c.classList.add('is-bump');
    } else if (broke && !reduce) {
      void c.offsetWidth;
      c.classList.add('is-break');
      setTimeout(function () { c.classList.remove('is-on', 'is-hot', 'is-blaze', 'is-break'); }, 520);
    } else {
      c.classList.remove('is-on', 'is-hot', 'is-blaze');
    }
  }
  function hudAdd(pts) {
    if (!hud || !pts) return;
    hud.pts += pts;
    if (reduce) { hud.shown = hud.pts; hud.ptsN.textContent = String(hud.pts); return; }
    /* The number rolls up once the "+N pts" has floated up to it. */
    setTimeout(function () {
      cancelAnimationFrame(hud.raf);
      var from = hud.shown, to = hud.pts, t0 = performance.now();
      hud.ptsBox.classList.remove('is-bump');
      void hud.ptsBox.offsetWidth;
      hud.ptsBox.classList.add('is-bump');
      (function step() {
        var p = Math.min(1, (performance.now() - t0) / 450);
        hud.shown = Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3)));
        hud.ptsN.textContent = String(hud.shown);
        if (p < 1) hud.raf = requestAnimationFrame(step);
      })();
    }, 380);
  }

  /* ---------- A coloured glow around the edge of the screen: green when right, red when wrong ---------- */
  function screenFlash(kind) {
    if (reduce) return;
    var f = el('div', { class: 'scr-flash is-' + (kind === 'bad' ? 'bad' : 'good'), 'aria-hidden': 'true' });
    document.body.appendChild(f);
    setTimeout(function () { if (f.parentNode) f.remove(); }, 700);
  }

  /* ---------- "Ready? Go!" when a level starts. A click or a key skips it. ---------- */
  function levelIntro() {
    var cfg = window.BITSY || {};
    // the level is on screen: the loading screen goes (assets/js/loader.js)
    if (window.BitsyLoader) window.BitsyLoader.done();
    else { var gl = document.getElementById('gload'); if (gl) gl.hidden = true; }
    if (reduce || document.getElementById('lvl-intro')) return;
    var word = el('b', { class: 'lvl-intro-word', text: T('Ready?') });
    var box = el('div', { class: 'lvl-intro', id: 'lvl-intro', 'aria-hidden': 'true' }, [
      el('div', { class: 'lvl-intro-card' }, [
        el('p', { class: 'lvl-intro-eyebrow', text: T('Game :n', { n: cfg.game }) + ' · ' + (cfg.levelName || '') }),
        el('p', { class: 'lvl-intro-topic', text: cfg.levelTopic || cfg.gameName || '' }),
        word
      ])
    ]);
    var timers = [];
    function close() {
      timers.forEach(clearTimeout);
      window.removeEventListener('keydown', close, true);
      if (box.parentNode) box.remove();
    }
    box.addEventListener('pointerdown', close);
    window.addEventListener('keydown', close, true);
    document.body.appendChild(box);
    sfx('whoosh');
    timers.push(setTimeout(function () { sfx('ready'); }, 250));
    timers.push(setTimeout(function () {
      word.textContent = T('Go!');
      word.classList.add('is-go');
      sfx('go');
    }, 850));
    timers.push(setTimeout(function () { box.classList.add('is-out'); }, 1450));
    timers.push(setTimeout(close, 1800));
  }

  /* ---------- Small visual helpers ---------- */
  function sparkleAt(around, z) {
    if (reduce) return;
    var r = around.getBoundingClientRect();
    var s = el('span', { class: 'sparkle' });
    if (z) s.style.zIndex = z;   // above a dialog or the "Level complete!" band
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
    var f = el('span', { class: 'pts-float', text: T('+:n pts', { n: pts }) });
    f.style.left = (r.left + r.width / 2) + 'px';
    f.style.top = (r.top + 8) + 'px';
    document.body.appendChild(f);
    setTimeout(function () { if (f.parentNode) f.remove(); }, 1000);
  }

  /* A right answer: the chime, a green glow round the screen, sparkles and "+N pts" (pts 0: no points). */
  function good(node, pts) {
    sfx('good', streakGet());
    screenFlash('good');
    if (pts) hudAdd(pts);
    if (reduce || !node) return;
    sparkle(node);
    if (pts) floatPoints(node, pts);
  }
  /* The same, with a green ring and a bounce on the button that was right. */
  function celebrate(node, pts) {
    good(node, pts);
    if (reduce || !node) return;
    node.classList.add('is-celebrate');
    setTimeout(function () { node.classList.remove('is-celebrate'); }, 700);
  }
  /* A wrong answer: the "bonk", a red glow round the screen and a small sideways nudge. */
  function nudge(node) {
    sfx('bad');
    screenFlash('bad');
    if (reduce || !node) return;
    node.classList.remove('is-nudge');
    void node.offsetWidth;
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
    sfx('badge');
    var pop = el('div', { class: 'badge-pop', role: 'status' }, [
      el('span', { class: 'badge-pop-ico', html: badges[0].svg }),
      el('span', {}, [
        el('b', { text: T('Badge unlocked!') }),
        el('small', { text: badges.map(function (b) { return b.name; }).join(', ') })
      ])
    ]);
    document.body.appendChild(pop);
    confetti(90);
    setTimeout(function () { pop.classList.add('is-out'); }, 2600);
    setTimeout(function () { if (pop.parentNode) pop.remove(); }, 3100);
  }

  soundButton();

  window.Bitsy = {
    el: el, shuffle: shuffle, esc: esc, submit: submit, finishLevel: finishLevel,
    showReport: showReport, draggable: draggable, pic: pic, T: T,
    streak: { hit: streakHit, miss: streakMiss, count: streakGet },
    celebrate: celebrate, good: good, nudge: nudge, bad: nudge, shake: shake, sparkle: sparkle, confetti: confetti,
    sfx: sfx, flash: screenFlash, hud: hudMake, levelIntro: levelIntro
  };
})();
