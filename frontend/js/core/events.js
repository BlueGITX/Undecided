function bindEvents() {
  if (bindEvents.done) return;
  bindEvents.done = true;

  document.addEventListener('click', (ev) => {
    const t = ev.target.closest('[data-a]');
    if (!t) return;
    if (t.classList.contains('dim') && ev.target !== t) return;
    const fn = A[t.dataset.a];
    if (fn) fn(t.dataset);
  });

  const LIVE = ['q', 'mq', 'eiq', 'iq', 'sq', 'esq'];

  document.addEventListener('input', (ev) => {
    const t = ev.target;
    if (t.dataset.o != null) {
      t.value = t.value.replace(/\D/g, '').slice(-1);
      if (t.value && t.nextElementSibling) t.nextElementSibling.focus();
      return;
    }
    const k = t.dataset.m;
    if (!k) return;
    F[k] = t.value;
    if (S.err) S.err = '';
    if (k == 'pw1' && $('#str')) {
      const s = str(t.value);
      [...$('#str').children].forEach((b, i) => (b.style.background = i < s ? ['#e0364a', '#f5a623', '#e8d44d', '#43d18d'][s - 1] : ''));
    }
    if (LIVE.includes(k)) {
      redraw();
      const n = document.querySelector('[data-m="' + k + '"]');
      if (n) {
        n.focus();
        n.setSelectionRange(n.value.length, n.value.length);
      }
    } else Store.persist();
  });

  document.addEventListener('keydown', (ev) => {
    const t = ev.target,
      m = t.dataset && t.dataset.m;
    if (t.dataset && t.dataset.o != null && ev.key == 'Backspace' && !t.value && t.previousElementSibling) {
      t.previousElementSibling.focus();
      return;
    }
    if (ev.key != 'Enter') return;
    if (m == 'eiq') {
      ev.preventDefault();
      A.eadd({ c: F.eiq });
    } else if (m == 'esq') {
      ev.preventDefault();
      A.skadd({ c: F.esq });
    } else if (m == 'iq') {
      ev.preventDefault();
      if (F.iq) A.intAdd({ c: F.iq });
    } else if (m == 'sq') {
      ev.preventDefault();
      if (F.sq) A.skillAdd({ s: F.sq });
    } else if (t.id == 'ci') A.send();
    else if (S.sc == 'signin' && m == 'pw') A.signin();
    else if (S.sc == 'signup' && m == 'pw2') A.signup();
  });

  // Keep the desktop sidebar in sync with whatever screen is drawn
  new MutationObserver(syncSB).observe($('#v'), { childList: true });
}
