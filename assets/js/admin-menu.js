/*
 * The content manager's side panel and account pop-ups (includes/admin-menu.php).
 *
 * - When the panel opens, the open page's link gets the focus.
 * - The options under the profile (the gear) open pop-up windows. Each sends its
 *   form to admin/account.php in the background: errors show in the window, and
 *   when it worked the window closes by itself and a short message shows at the
 *   bottom of the screen, then goes away.
 * Without this script the panel still opens (it is a popover), and the options
 * are plain links to admin/account.php.
 */
(function () {
  'use strict';
  var panel = document.getElementById('sidenav');
  if (!panel) return;
  var menuBtn = document.querySelector('.menu-btn');
  var acct = panel.querySelector('details.acct');

  if (panel.showPopover) {
    panel.addEventListener('toggle', function (e) {
      if (e.newState !== 'open') {
        if (acct && !document.body.classList.contains('page-account')) acct.open = false;   // closed again next time
        return;
      }
      var a = panel.querySelector('.sidenav-body .is-active') || panel.querySelector('.sidenav-body a');
      if (a) a.focus({ preventScroll: true });
    });
  }

  // on a short screen the account options open below the edge: bring them into view
  if (acct) {
    acct.addEventListener('toggle', function () {
      if (!acct.open || (panel.showPopover && !panel.matches(':popover-open'))) return;
      var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var last = panel.querySelector('.nav-out') || acct;
      last.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
    });
  }

  /* ---------- a short message that goes away by itself ---------- */
  var CHECK = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
  function toast(msg) {
    document.querySelectorAll('.toast').forEach(function (old) { old.remove(); });
    var el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    el.innerHTML = '<span class="toast-ico">' + CHECK + '</span><span class="toast-txt"></span>';
    el.querySelector('.toast-txt').textContent = msg;
    document.body.appendChild(el);
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('is-in'); }); });
    setTimeout(function () {
      el.classList.remove('is-in');
      setTimeout(function () { el.remove(); }, 450);
    }, 3800);
  }

  /* ---------- show or hide a password ---------- */
  function setEye(btn, show) {
    var input = btn.parentNode.querySelector('input');
    input.type = show ? 'text' : 'password';
    btn.setAttribute('aria-pressed', show ? 'true' : 'false');
    var label = btn.getAttribute(show ? 'data-hide' : 'data-show');
    btn.setAttribute('aria-label', label);
    btn.title = label;
  }
  document.querySelectorAll('.pw-eye').forEach(function (btn) {
    btn.addEventListener('click', function () { setEye(btn, btn.getAttribute('aria-pressed') !== 'true'); });
  });

  /* ---------- errors in a form ---------- */
  function clearErrors(form) {
    form.querySelectorAll('[data-err]').forEach(function (el) { el.hidden = true; el.textContent = ''; });
    form.querySelectorAll('[aria-invalid]').forEach(function (el) { el.removeAttribute('aria-invalid'); });
  }
  function showErrors(form, errors) {
    clearErrors(form);
    var first = null;
    Object.keys(errors).forEach(function (key) {
      var box = form.querySelector('[data-err="' + key + '"]');
      if (!box) box = form.querySelector('[data-err="form"]');
      box.textContent = errors[key];
      box.hidden = false;
      var input = form.querySelector('[name="' + key + '"]');
      if (input) {
        input.setAttribute('aria-invalid', 'true');
        if (!first) first = input;
      }
    });
    if (first) { first.focus(); first.select && first.select(); }
  }

  /* ---------- the pop-up windows ---------- */
  function firstField(dlg) { return dlg.querySelector('input:not([type=hidden])'); }

  document.querySelectorAll('[data-dialog]').forEach(function (link) {
    var dlg = document.getElementById(link.getAttribute('data-dialog'));
    if (!dlg || typeof dlg.showModal !== 'function') return;     // an old browser: the link opens the account page
    link.addEventListener('click', function (e) {
      e.preventDefault();
      if (panel.hidePopover && panel.matches(':popover-open')) panel.hidePopover();
      dlg.showModal();
      var f = firstField(dlg);
      if (f) f.focus();
    });
  });

  document.querySelectorAll('dialog.acct-dlg').forEach(function (dlg) {
    var form = dlg.querySelector('form');
    var send = form.querySelector('button[type=submit]');

    dlg.querySelectorAll('[data-close]').forEach(function (b) {
      b.addEventListener('click', function () { dlg.close(); });
    });
    // a click on the dimmed page outside the window closes it (not a drag that ends there)
    var downOnBackdrop = false;
    dlg.addEventListener('pointerdown', function (e) { downOnBackdrop = e.target === dlg; });
    dlg.addEventListener('click', function (e) {
      if (e.target === dlg && downOnBackdrop) dlg.close();
      downOnBackdrop = false;
    });
    // closed: start fresh next time, and go back to the menu button
    dlg.addEventListener('close', function () {
      form.reset();
      clearErrors(form);
      form.querySelectorAll('.pw-eye').forEach(function (b) { setEye(b, false); });
      if (menuBtn) menuBtn.focus({ preventScroll: true });
    });

    form.addEventListener('submit', function (e) {
      if (!window.fetch || !window.FormData) return;            // the plain form post still works
      e.preventDefault();
      if (form.classList.contains('is-busy')) return;
      form.classList.add('is-busy');
      send.disabled = true;
      var fail = form.getAttribute('data-fail');
      // getAttribute: the hidden field named "action" hides the form's own .action
      fetch(form.getAttribute('action'), {
        method: 'POST', body: new FormData(form), credentials: 'same-origin',
        headers: { Accept: 'application/json' }
      })
        .then(function (r) { return r.json().catch(function () { return null; }); })
        .then(function (res) {
          form.classList.remove('is-busy');
          send.disabled = false;
          if (!res) { showErrors(form, { form: fail }); return; }
          if (!res.ok) { showErrors(form, res.errors || { form: fail }); return; }
          if (res.name) {
            document.querySelectorAll('[data-my-name]').forEach(function (el) { el.textContent = res.name; });
            document.querySelectorAll('.sidenav-avatar').forEach(function (el) { el.textContent = res.initials || ''; });
            var input = form.querySelector('[name=full_name]');
            if (input) input.defaultValue = res.name;               // the window shows the new name next time
          }
          if (form.querySelector('[name=action]').value === 'password') {
            document.querySelectorAll('[data-default-warning]').forEach(function (el) { el.remove(); });
          }
          dlg.close();
          toast(res.message);
        })
        .catch(function () {
          form.classList.remove('is-busy');
          send.disabled = false;
          showErrors(form, { form: fail });
        });
    });
  });
})();
