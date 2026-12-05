
const TAB_SCREENS = { home: 'home', search: 'search', msg: 'msgs', rev: 'reviews', profile: 'profile' };

Object.assign(A, {
  tab(d) {
    S.st = [];
    if (d.k == 'home') S.tab = 'obj';
    go(TAB_SCREENS[d.k] || 'home', {}, 0);
  },
  htab(d) {
    S.tab = d.k;
    S.arg = {};
    S.err = '';
    redraw();
  },
  all(d) {
    S.arg = { all: d.k };
    redraw();
  },
  skill(d) {
    F.q = d.s.split(' ')[0];
    A.tab({ k: 'search' });
  },
  user(d) {
    go('user', { id: +d.id });
  },
  notif() {
    go('notif');
  },
  chat(d) {
    go('chat', { id: +d.id });
  },

  request(d) {
    const id = +d.id;
    if (S.req[id] == 'acc') {
      F.sw = pp(id).n;
      S.tab = 'ses';
      S.st = [];
      return go('home', { add: 1 }, 0);
    }
    if (!S.req[id]) {
      S.req[id] = 'sent';
      toast('Request sent');
    }
    redraw();
  },
  fav(d) {
    S.fav[d.id] = !S.fav[d.id];
    redraw();
  },
  nacc() {
    S.req[5] = 'acc';
    redraw();
  },
  ndec() {
    S.req[5] = 'dec';
    redraw();
  },

  addopen() {
    const d = new Date(),
      f = (x) => x.toISOString().slice(0, 10);
    F.t1 = F.t1 || '18:00';
    F.t2 = F.t2 || '19:00';
    F.d1 = F.d1 || f(d);
    F.d2 = F.d2 || f(new Date(d.getTime() + 30 * 864e5));
    S.arg = { add: 1 };
    redraw();
  },
  addses() {
    const p = P.find((x) => x.n.toLowerCase() == (F.sw || '').trim().toLowerCase()),
      dm = (x) => (x ? x.slice(8, 10) + '.' + x.slice(5, 7) : '');
    if (!p) S.err = 'Choose a person from the list';
    else if (!String(F.ss || '').trim()) S.err = 'Enter a subject';
    else if (!F.t1 || !F.t2 || F.t2 <= F.t1) S.err = 'Set a start and an end time (end must be after start)';
    else if (!F.d1 || !F.d2 || F.d2 < F.d1) S.err = 'Pick the first and last day (last day can’t be before the first)';
    else {
      S.ses.push({ p: p.id, n: p.n, s: String(F.ss).trim(), t: F.t1 + ' - ' + F.t2, d: dm(F.d1) + ' - ' + dm(F.d2) });
      F.sw = F.ss = F.t1 = F.t2 = F.d1 = F.d2 = '';
      S.err = '';
      S.arg = {};
      toast('Session added');
      return redraw();
    }
    redraw();
  },
  fin(d) {
    ovl('fin', { i: +d.i });
  },
  finyes() {
    const s = S.ses.splice(S.ov.i, 1)[0];
    if (s) S.fin.unshift({ p: s.p, r: 0, k: ++S.fk });
    ovl('fdone');
  },
  canc(d) {
    ovl('canc', { i: +d.i });
  },
  cancyes() {
    S.ses.splice(S.ov.i, 1);
    S.ov = null;
    redraw();
    toast('Session cancelled');
  },

  star(d) {
    S.fin[d.i].r = +d.n;
    redraw();
  },
  rate(d) {
    const f = S.fin[+d.i];
    if (!f) return;
    if (!f.r) return toast('Tap a star to rate first');
    S.fin.splice(+d.i, 1);
    S.given.unshift({ p: f.p, r: f.r, c: String(F['rc' + f.k] || '').trim() });
    delete F['rc' + f.k];
    ovl('thx');
  },
});
s