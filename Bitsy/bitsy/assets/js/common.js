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
      return r.json().catch(function () { return { error: 'The server sent an unexpected answer.' }; })
        .then(function (data) { if (!r.ok || data.error) throw new Error(data.error || 'Could not save your score.'); return data; });
    });
  }

  function starsFor(score) {
    var n = score >= 90 ? 3 : (score >= window.BITSY.passMark ? 2 : 1);
    var s = '';
    for (var i = 1; i <= 3; i++) {
      s += '<svg width="34" height="34" viewBox="0 0 24 24" class="' + (i <= n ? 'on' : 'off') + '"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z"/></svg>';
    }
    return '<div class="stars big">' + s + '</div>';
  }

  function fmt(n) { return (Math.round(n * 10) / 10).toString(); }

  /* Progress report after a level. */
  function showReport(rep, extraHtml) {
    var cfg = window.BITSY;
    var msg = rep.passed
      ? (rep.score === 100 ? 'Perfect! You got everything right.' : 'Great job! You passed this level.')
      : 'Good try! Score ' + rep.passMark + '% or more to pass. Every try helps you learn.';
    var gainLine;
    if (rep.gain === null || rep.gain === undefined) {
      gainLine = rep.baseline >= 100
        ? 'You already scored 100% on this part of the knowledge check.'
        : 'Play more to see your improvement.';
    } else {
      gainLine = 'Your improvement in ' + esc(cfg.gameName) + ': <b class="gain ' + (rep.gain >= 0 ? 'up' : 'down') + '">' + esc(rep.gainText) + '</b>';
    }
    var nextBtn = '';
    if (rep.nextLevel && rep.nextUnlocked) {
      nextBtn = '<a class="btn btn-lg" href="' + cfg.playUrl + '?game=' + cfg.game + '&level=' + rep.nextLevel + '">Next level →</a>';
    }
    var badges = '';
    if (rep.newBadges && rep.newBadges.length) {
      badges = '<div class="rep-badges"><h3>New badge' + (rep.newBadges.length > 1 ? 's' : '') + '!</h3><ul>' +
        rep.newBadges.map(function (b) {
          return '<li>' + b.svg + '<div><b>' + esc(b.name) + '</b><span>' + esc(b.desc) + '</span></div></li>';
        }).join('') + '</ul></div>';
    }
    var html =
      '<div class="modal-card report-card" role="dialog" aria-modal="true" aria-labelledby="rep-title">' +
        '<p class="eyebrow">' + esc(cfg.gameName) + ' · ' + esc(cfg.levelName) + ' · Progress report</p>' +
        '<h2 id="rep-title">' + rep.score + '%</h2>' +
        starsFor(rep.score) +
        '<p class="rep-msg">' + msg + '</p>' +
        (rep.justUnlocked ? '<p class="rep-unlock">New level open: ' + ['', 'Easy', 'Medium', 'Hard'][rep.nextLevel] + '!</p>' : '') +
        '<dl class="rep-stats">' +
          '<div><dt>Correct</dt><dd>' + rep.correct + ' of ' + rep.total + '</dd></div>' +
          '<div><dt>Best on this level</dt><dd>' + rep.best + '%</dd></div>' +
          '<div><dt>Starting score</dt><dd>' + (rep.baseline === null ? '–' : rep.baseline + '%') + '</dd></div>' +
          '<div><dt>Current game score</dt><dd>' + (rep.current === null ? '–' : fmt(rep.current) + '%') + '</dd></div>' +
        '</dl>' +
        '<p class="rep-gain">' + gainLine + '</p>' +
        '<p class="formula small">Improvement = (current − starting) ÷ (100 − starting)</p>' +
        (extraHtml || '') +
        badges +
        '<div class="row-actions">' +
          nextBtn +
          '<a class="btn btn-lg btn-ghost" href="' + cfg.playUrl + '?game=' + cfg.game + '&level=' + cfg.level + '">Play again</a>' +
          '<a class="btn btn-lg btn-ghost" href="' + (rep.allPlayed ? cfg.reportUrl : cfg.dashboardUrl) + '">' + (rep.allPlayed ? 'See final report' : 'My games') + '</a>' +
        '</div>' +
      '</div>';
    var overlay = el('div', { class: 'modal', html: html });
    document.body.appendChild(overlay);
    var first = overlay.querySelector('.btn');
    if (first) first.focus();
  }

  function showError(err, retry) {
    var overlay = el('div', { class: 'modal' }, [
      el('div', { class: 'modal-card', role: 'alertdialog' }, [
        el('h2', { text: 'Your score was not saved' }),
        el('p', { text: err && err.message ? err.message : String(err) }),
        el('div', { class: 'row-actions' }, [
          el('button', { class: 'btn btn-lg', type: 'button', text: 'Try again', onclick: function () { overlay.remove(); retry(); } }),
          el('a', { class: 'btn btn-lg btn-ghost', href: window.BITSY.dashboardUrl, text: 'My games' })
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
   * opts.targets: CSS selector of drop targets; opts.onDrop(targetElement)
   */
  function draggable(node, opts) {
    var pid = null, sx = 0, sy = 0, dragging = false, ghost = null, rect = null, over = null, suppress = false;
    function targetAt(x, y) {
      var hit = document.elementFromPoint(x, y);
      return hit ? hit.closest(opts.targets) : null;
    }
    function setOver(t) {
      if (over === t) return;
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
        var t = cancelled ? null : targetAt(e.clientX, e.clientY);
        setOver(null);
        if (t) opts.onDrop(t);
      }
      dragging = false;
    }
    node.addEventListener('click', function (e) {
      if (suppress) { suppress = false; e.stopImmediatePropagation(); e.preventDefault(); }
    }, true);
    node.addEventListener('pointerdown', function (e) {
      if (node.disabled || node.classList.contains('is-done') || (e.pointerType === 'mouse' && e.button !== 0)) return;
      if (e.pointerType === 'mouse') e.preventDefault();   // stop text selection while dragging
      pid = e.pointerId; sx = e.clientX; sy = e.clientY; dragging = false;
      try { node.setPointerCapture(pid); } catch (err) { /* ignore */ }
    });
    node.addEventListener('pointermove', function (e) {
      if (pid === null || e.pointerId !== pid) return;
      if (!dragging && Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > 10) {
        dragging = true;
        rect = node.getBoundingClientRect();
        ghost = node.cloneNode(true);
        ghost.classList.add('drag-ghost');
        ghost.style.width = rect.width + 'px';
        document.body.appendChild(ghost);
        document.body.classList.add('is-dragging-part');
        node.classList.add('is-dragging');
      }
      if (dragging) {
        ghost.style.left = (e.clientX - rect.width / 2) + 'px';
        ghost.style.top = (e.clientY - rect.height / 2) + 'px';
        setOver(targetAt(e.clientX, e.clientY));
      }
    });
    node.addEventListener('pointerup', function (e) { end(e, false); });
    node.addEventListener('pointercancel', function (e) { end(e, true); });
  }

  window.Bitsy = { el: el, shuffle: shuffle, esc: esc, submit: submit, finishLevel: finishLevel, showReport: showReport, draggable: draggable };
})();
