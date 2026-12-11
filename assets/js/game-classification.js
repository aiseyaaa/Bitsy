/*
 * Game 2: Classification
 * Drag (or tap) each device into the Input, Output or Storage box.
 * A device counts as correct only if it goes into the right box on the first try.
 */
(function () {
  var cfg = window.BITSY, B = window.Bitsy, I = window.BitsyIcons, el = B.el;
  var root = document.getElementById('game');
  var items = B.shuffle(cfg.items || []);

  if (items.length < 2) {
    root.appendChild(el('div', { class: 'card' }, [
      el('h2', { text: 'This level has no devices yet' }),
      el('p', { text: 'The content manager needs to add at least two devices to this level.' }),
      el('a', { class: 'btn', href: cfg.dashboardUrl, text: 'Back to my games' })
    ]));
    return;
  }

  var CLASSES = {
    input: { label: 'Input', rule: 'Sends information INTO the computer.', arrow: 'M14 32 H44 M34 22 L44 32 L34 42' },
    output: { label: 'Output', rule: 'Shows or plays information FROM the computer.', arrow: 'M50 32 H20 M30 22 L20 32 L30 42' },
    storage: { label: 'Storage', rule: 'Keeps files saved, even when the power is off.', arrow: 'M18 20 H46 V44 H18 Z M18 30 H46' }
  };

  var missed = {};
  var placedBin = {};   // item id -> the box the learner finally put it in
  var placed = 0;
  var selected = null;
  var cardsById = {};

  var progressFill = el('i');
  var progressText = el('span', { class: 'prog-text' });
  var scoreText = el('span', { class: 'prog-score' });
  var tray = el('div', { class: 'g2-tray', 'aria-label': 'Devices to sort' });
  var feedback = el('div', { class: 'feedback-line', role: 'status', text: 'Drag each device into the right box. Or tap a device, then tap a box.' });
  var bins = el('div', { class: 'g2-bins' });
  var binLists = {};

  root.appendChild(el('div', { class: 'prog' }, [
    el('div', { class: 'prog-bar' }, [progressFill]), el('div', { class: 'prog-meta' }, [progressText, scoreText])
  ]));
  root.appendChild(el('section', { class: 'card g2-tray-wrap' }, [el('h2', { class: 'tray-title', text: 'Devices' }), tray]));
  root.appendChild(feedback);
  root.appendChild(bins);

  Object.keys(CLASSES).forEach(function (key) {
    var c = CLASSES[key];
    var list = el('ul', { class: 'bin-list' });
    binLists[key] = list;
    var bin = el('div', { class: 'bin bin-' + key, 'data-class': key, onclick: function () { dropOn(key); } }, [
      el('button', { class: 'bin-head', type: 'button', 'aria-label': 'Put in ' + c.label }, [
        el('span', { class: 'bin-ico', html: '<svg viewBox="0 0 64 64" width="40" height="40"><path d="' + c.arrow + '" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>' }),
        el('span', {}, [el('b', { text: c.label }), el('small', { text: c.rule })])
      ]),
      list
    ]);
    bins.appendChild(bin);
  });

  function updateProgress() {
    progressFill.style.width = Math.round(placed / items.length * 100) + '%';
    progressText.textContent = placed + ' of ' + items.length + ' sorted';
    var firstTry = items.filter(function (it) { return it._placed && !missed[it.id]; }).length;
    scoreText.textContent = firstTry + ' right on the first try';
  }

  function select(item) {
    if (selected) cardsById[selected.id].classList.remove('is-selected');
    selected = item;
    cardsById[item.id].classList.add('is-selected');
    feedback.className = 'feedback-line';
    feedback.textContent = 'Where does the ' + item.name + ' go? Tap Input, Output or Storage.';
  }

  function dropOn(key, item) {
    item = item || selected;
    if (!item) {
      feedback.className = 'feedback-line';
      feedback.textContent = 'First pick a device from the list above.';
      return;
    }
    var card = cardsById[item.id];
    if (item.device_class === key) {
      item._placed = true;
      placedBin[item.id] = key;
      placed++;
      card.remove();
      binLists[key].appendChild(el('li', { class: 'pop-in' + (missed[item.id] ? ' late' : '') }, [
        el('span', { class: 'mini-pic', html: I.forItem(item) }), el('span', { text: item.name })
      ]));
      /* The box glows when a device lands in it. */
      var binEl = bins.querySelector('.bin[data-class="' + key + '"]');
      if (binEl) {
        binEl.classList.add('is-glow');
        setTimeout(function () { binEl.classList.remove('is-glow'); }, 650);
      }
      /* A device first dropped in the wrong box does not add to the streak. */
      if (!missed[item.id]) B.streak.hit(); else B.streak.miss();
      selected = null;
      feedback.className = 'feedback-line is-good';
      feedback.innerHTML = '<b>Yes! ' + B.esc(item.name) + ' is ' + (key === 'storage' ? 'a' : 'an') + ' ' + CLASSES[key].label.toLowerCase() +
        ' device.</b> ' + B.esc(item.description);
      updateProgress();
      if (placed === items.length) finish();
    } else {
      missed[item.id] = true;
      card.classList.add('shake');
      setTimeout(function () { card.classList.remove('shake'); }, 450);
      B.streak.miss();
      feedback.className = 'feedback-line is-bad';
      feedback.innerHTML = '<b>Not ' + CLASSES[key].label + '.</b> ' + B.esc(item.name) + ': ' + B.esc(item.description) +
        ' Think: does it send information in, show or play it out, or keep it saved?';
      updateProgress();
    }
  }

  items.forEach(function (item) {
    var card = el('button', { class: 'dev-card', type: 'button', onclick: function () { select(item); } }, [
      el('span', { class: 'pic', html: I.forItem(item) }), el('span', { class: 'dev-name', text: item.name })
    ]);
    B.draggable(card, {
      targets: '.bin',
      onDrop: function (bin) { dropOn(bin.getAttribute('data-class'), item); }
    });
    cardsById[item.id] = card;
    tray.appendChild(card);
  });
  updateProgress();

  function finish() {
    tray.appendChild(el('p', { class: 'muted', text: 'All sorted! Saving your score…' }));
    var answers = items.map(function (it) { return { item_id: it.id, bin: placedBin[it.id], first_try: !missed[it.id] }; });
    setTimeout(function () { B.finishLevel({ answers: answers }); }, 600);
  }
})();
