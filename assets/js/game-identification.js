/*
 * Game 1: Identification
 * Easy: peripherals and common devices. Medium: system unit parts.
 * Hard: cables, then a round matching cables to their ports.
 * Two kinds of questions: "What is this called?" (picture -> name)
 * and "Which one is the ...?" (name -> picture). After every answer the
 * learner reads what the part does.
 */
(function () {
  var cfg = window.BITSY, B = window.Bitsy, I = window.BitsyIcons, el = B.el, T = B.T;
  var root = document.getElementById('game');
  var pool = cfg.items || [];
  var all = cfg.allItems || [];

  if (pool.length < 2) {
    root.appendChild(el('div', { class: 'card' }, [
      el('h2', { text: T('This level has no content yet') }),
      el('p', { text: T('The content manager needs to add at least two parts to this level.') }),
      el('a', { class: 'btn', href: cfg.dashboardUrl, text: T('Back to my games') })
    ]));
    return;
  }

  /* ---------- Build the list of steps ---------- */
  var nQuestions = Math.min(cfg.level === 3 ? 6 : 8, pool.length);
  var steps = B.shuffle(pool).slice(0, nQuestions).map(function (item, i) {
    return { type: i % 2 === 0 ? 'name' : 'picture', item: item };
  });
  if (cfg.level === 3) {
    var matchable = pool.filter(function (it) { return it.port_icon; });
    if (matchable.length >= 2) {
      steps.push({ type: 'match', items: B.shuffle(matchable).slice(0, Math.min(5, matchable.length)) });
    }
  }
  var totalUnits = steps.reduce(function (n, s) { return n + (s.type === 'match' ? s.items.length : 1); }, 0);
  /* Points for the n-th right answer: they add up to the level score (100 for a perfect level). */
  function ptsFor(n) { return Math.round(100 * n / totalUnits) - Math.round(100 * (n - 1) / totalUnits); }

  var results = [];      // { item_id, correct } sent to the server
  var doneUnits = 0;
  var correctUnits = 0;
  var stepIndex = 0;

  /* ---------- Layout ---------- */
  var progressFill = el('i');
  var progressText = el('span', { class: 'prog-text' });
  var scoreText = el('span', { class: 'prog-score' });
  var stage = el('div', { class: 'g1-stage' });
  root.appendChild(el('div', { class: 'prog' }, [
    el('div', { class: 'prog-bar' }, [progressFill]),
    el('div', { class: 'prog-meta' }, [progressText, el('span', { class: 'prog-right' }, [B.hud(), scoreText])])
  ]));
  root.appendChild(stage);

  function updateProgress() {
    progressFill.style.width = Math.round(doneUnits / totalUnits * 100) + '%';
    var s = steps[stepIndex];
    progressText.textContent = s
      ? (s.type === 'match' ? T('Final round: match cables to ports') : T('Question :n of :total', { n: stepIndex + 1, total: nQuestions }))
      : T('Finished');
    scoreText.textContent = T(':n correct', { n: correctUnits });
  }

  function record(item, choice, firstTry) {
    var ok = (choice === item.id) && (firstTry !== false);
    results.push({ item_id: item.id, choice: choice, first_try: firstTry !== false });
    doneUnits++;
    if (ok) correctUnits++;
    updateProgress();
  }

  function kindWord(item) {
    return T(item.category === 'cable' ? 'cable' : (item.category === 'system_unit' ? 'part' : 'device'));
  }

  /* Wrong choices: same level first, then same category, then anything. */
  function distractors(item, n) {
    var seen = {}; seen[item.name] = true;
    var out = [];
    function add(list) {
      B.shuffle(list).forEach(function (c) {
        if (out.length < n && !seen[c.name]) { seen[c.name] = true; out.push(c); }
      });
    }
    add(pool.filter(function (c) { return c.id !== item.id; }));
    add(all.filter(function (c) { return c.category === item.category; }));
    add(all);
    return out;
  }

  function learnBox(item, ok, extra) {
    return el('div', { class: 'feedback ' + (ok ? 'is-good' : 'is-bad'), role: 'status' }, [
      el('p', { class: 'feedback-title', html: ok ? T('Correct!') : T('Not quite.') + ' ' + (extra || '') }),
      el('div', { class: 'learn' }, [
        B.pic('div', 'learn-pic', item, 'live', true),
        el('div', {}, [el('b', { text: item.name }), el('p', { text: item.description })])
      ])
    ]);
  }

  function nextButton() {
    var btn = el('button', { class: 'btn btn-lg next-btn', type: 'button', text: stepIndex + 1 < steps.length ? T('Next') : T('See my score'),
      onclick: function () { stepIndex++; B.sfx('whoosh'); render(); } });
    setTimeout(function () { btn.focus(); }, 30);
    return btn;
  }

  /* ---------- Question: picture -> name ---------- */
  function renderName(step) {
    var item = step.item;
    var choices = B.shuffle([item].concat(distractors(item, 3)));
    var card = el('section', { class: 'q-card card' });
    var feedbackSlot = el('div');
    var opts = el('div', { class: 'q-options' });
    choices.forEach(function (c) {
      opts.appendChild(el('button', {
        class: 'opt', type: 'button', text: c.name,
        onclick: function (e) {
          var ok = c.id === item.id;
          Array.prototype.forEach.call(opts.children, function (b, i) {
            b.disabled = true;
            if (choices[i].id === item.id) b.classList.add('is-right');
          });
          if (!ok) e.currentTarget.classList.add('is-wrong');
          if (ok) { B.celebrate(e.currentTarget, ptsFor(correctUnits + 1)); B.streak.hit(); }
          else { B.nudge(e.currentTarget); B.streak.miss(); }
          record(item, c.id, true);
          feedbackSlot.appendChild(learnBox(item, ok, T('This is the :name.', { name: '<b>' + B.esc(item.name) + '</b>' })));
          feedbackSlot.appendChild(nextButton());
        }
      }));
    });
    card.appendChild(el('p', { class: 'q-prompt', text: T('What is this :kind called?', { kind: kindWord(item) }) }));
    card.appendChild(B.pic('div', 'q-picture', item, 'live'));   // a 3D model to turn, when there is one
    card.appendChild(opts);
    card.appendChild(feedbackSlot);
    stage.appendChild(card);
  }

  /* ---------- Question: name -> picture ---------- */
  function renderPicture(step) {
    var item = step.item;
    var choices = B.shuffle([item].concat(distractors(item, 3)));
    var card = el('section', { class: 'q-card card' });
    var feedbackSlot = el('div');
    var grid = el('div', { class: 'q-pictures' });
    choices.forEach(function (c, i) {
      var cap = el('span', { class: 'pic-cap', text: c.name });
      var btn = el('button', {
        class: 'pic-opt', type: 'button', 'aria-label': T('Picture :n', { n: i + 1 }),
        onclick: function (e) {
          var ok = c.id === item.id;
          Array.prototype.forEach.call(grid.children, function (b, j) {
            b.disabled = true;
            b.classList.add('show-cap');
            if (choices[j].id === item.id) b.classList.add('is-right');
          });
          if (!ok) e.currentTarget.classList.add('is-wrong');
          if (ok) { B.celebrate(e.currentTarget, ptsFor(correctUnits + 1)); B.streak.hit(); }
          else { B.nudge(e.currentTarget); B.streak.miss(); }
          record(item, c.id, true);
          feedbackSlot.appendChild(learnBox(item, ok, T('You picked the :name.', { name: '<b>' + B.esc(c.name) + '</b>' })));
          feedbackSlot.appendChild(nextButton());
        }
      }, [B.pic('span', 'pic', c, 'turn'), cap]);
      grid.appendChild(btn);
    });
    card.appendChild(el('p', { class: 'q-prompt', html: T('Which one is the :name?', { name: '<b>' + B.esc(item.name) + '</b>' }) }));
    card.appendChild(grid);
    card.appendChild(feedbackSlot);
    stage.appendChild(card);
  }

  /* ---------- Final round: match cables to ports ---------- */
  function renderMatch(step) {
    var items = step.items;
    var ports = B.shuffle(items);
    var selected = null;
    var tried = {};       // item id -> true once a wrong port was tried
    var matched = 0;
    var card = el('section', { class: 'q-card card match' });
    var feedback = el('div', { class: 'feedback-line', role: 'status' });
    var cableCol = el('div', { class: 'match-col' }, [el('h3', { text: T('Cables') })]);
    var portCol = el('div', { class: 'match-col' }, [el('h3', { text: T('Ports') })]);
    var cableBtns = {};

    function choose(item) {
      if (selected) cableBtns[selected.id].classList.remove('is-selected');
      if (selected !== item) B.sfx('pick');
      selected = item;
      cableBtns[item.id].classList.add('is-selected');
      feedback.className = 'feedback-line';
      feedback.textContent = T('Now tap the port where the :name plugs in.', { name: item.name });
    }

    function tryPort(item, portItem, portBtn) {
      if (!item || portBtn.classList.contains('is-done')) return;
      if (item.id === portItem.id) {
        cableBtns[item.id].classList.remove('is-selected');
        cableBtns[item.id].classList.add('is-done');
        cableBtns[item.id].disabled = true;
        portBtn.classList.add('is-done');
        portBtn.disabled = true;
        portBtn.querySelector('.port-name').textContent = item.port_name;
        record(item, portItem.id, !tried[item.id]);
        matched++;
        B.celebrate(portBtn, tried[item.id] ? 0 : ptsFor(correctUnits));   // points only for a first-try match, like the score (already counted above)
        /* A cable matched only after a wrong try does not extend the streak. */
        if (!tried[item.id]) B.streak.hit(); else B.streak.miss();
        selected = null;
        feedback.className = 'feedback-line is-good';
        feedback.textContent = T('Yes! The :name goes into the :port.', { name: item.name, port: item.port_name });
        if (matched === items.length) {
          card.appendChild(nextButton());
        }
      } else {
        tried[item.id] = true;
        B.nudge(portBtn);
        B.streak.miss();
        feedback.className = 'feedback-line is-bad';
        feedback.textContent = T('That port does not fit the :name. Look at the shape of the plug and try another one.', { name: item.name });
      }
    }

    items.forEach(function (item) {
      var b = el('button', { class: 'match-card', type: 'button', onclick: function () { choose(item); } },
        [B.pic('span', 'pic', item, 'card'), el('span', { class: 'match-name', text: item.name })]);
      B.draggable(b, {
        targets: '.port-card',
        onDrop: function (target) { choose(item); target.click(); }
      });
      cableBtns[item.id] = b;
      cableCol.appendChild(b);
    });
    ports.forEach(function (portItem) {
      var pb = el('button', { class: 'match-card port-card', type: 'button', 'aria-label': 'Port' },
        [el('span', { class: 'pic', html: I.svg(portItem.port_icon) }), el('span', { class: 'port-name match-name', text: '?' })]);
      pb.addEventListener('click', function () {
        if (!selected) {
          feedback.className = 'feedback-line';
          feedback.textContent = T('First tap a cable on the left (or drag it onto a port).');
          return;
        }
        tryPort(selected, portItem, pb);
      });
      portCol.appendChild(pb);
    });

    card.appendChild(el('p', { class: 'q-prompt', text: T('Match each cable to the port it plugs into.') }));
    card.appendChild(el('p', { class: 'muted', text: T('Tap a cable, then tap its port. You can also drag a cable onto a port.') }));
    card.appendChild(el('div', { class: 'match-cols' }, [cableCol, portCol]));
    card.appendChild(feedback);
    stage.appendChild(card);
  }

  function render() {
    stage.innerHTML = '';
    updateProgress();
    var s = steps[stepIndex];
    if (!s) {
      stage.appendChild(el('div', { class: 'card center' }, [el('p', { text: T('Saving your score…') })]));
      B.finishLevel({ answers: results });
      return;
    }
    if (s.type === 'name') renderName(s);
    else if (s.type === 'picture') renderPicture(s);
    else renderMatch(s);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  render();
  B.levelIntro();
})();
