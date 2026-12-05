
const addUnique = (list, value, max) => {
  const c = String(value || '')
    .trim()
    .slice(0, max);
  if (c && !list.some((x) => x.toLowerCase() == c.toLowerCase())) list.push(c);
  return c;
};
const toggleIn = (list, value) => {
  const i = list.indexOf(value);
  i < 0 ? list.push(value) : list.splice(i, 1);
};

Object.assign(A, {
  skillPick(d) {
    toggleIn(S.me.skills, d.s);
    S.err = '';
    redraw();
  },
  skillAdd(d) {
    if (!addUnique(S.me.skills, d.s, 40)) return;
    F.sq = '';
    S.err = '';
    redraw();
  },
  int(d) {
    toggleIn(S.me.ints, d.c);
    F.iq = '';
    S.err = '';
    redraw();
  },
  intAdd(d) {
    if (!addUnique(S.me.ints, d.c, 40)) return;
    F.iq = '';
    S.err = '';
    redraw();
  },

  pick(d) {
    S.pick = +d.i;
    redraw();
  },
  photoPrev() {
    S.pick = ((S.pick == null ? 0 : S.pick) - 1 + 20) % 20;
    redraw();
  },
  photoNext() {
    S.pick = ((S.pick == null ? 0 : S.pick) + 1) % 20;
    redraw();
  },
  photook() {
    S.me.av = S.pick == null ? 0 : S.pick;
    if (String(F.fn || '').trim()) S.me.name = String(F.fn).trim();
    go('about');
  },

  gen(d) {
    F.g = d.g;
    S.me.gender = d.g;
    S.err = '';
    redraw();
  },
  role(d) {
    S.me.role = d.r;
    S.err = '';
    redraw();
  },

  finish() {
    if (!S.me.role) {
      S.err = 'Choose how you want to use MindLend';
      return redraw();
    }
    const M = S.me;
    if (M.name === 'Name' && M.user) M.name = M.user;
    M.loc = String(F.loc || '').trim() || M.loc;
    M.gender = F.g || M.gender || '';
    if (F.dob) M.age = ageFrom(F.dob) || M.age;
    if (String(F.fn || '').trim()) M.name = String(F.fn).trim();
    S.st = [];
    S.tab = 'obj';
    go('home', {}, 0);
  },
});
