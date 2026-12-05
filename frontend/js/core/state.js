
const USER_DATA_KEYS = ['ses', 'fin', 'fk', 'given', 'recv', 'pub', 'fav', 'req', 'msgs', 'blocked', 'pv', 'dark', 'push'];
const UI_KEYS = ['uid', 'sc', 'arg', 'st', 'tab', 'sf', 'ma', 'rg', 'openReplies', 'ov', 'show', 'terms', 'otp', 'pick', 'replyTarget', 'eint', 'esk', 'eav'];
const SECRET_FIELDS = ['pw', 'pw1', 'pw2', 'cp0', 'cp1', 'cp2'];

const defaultUI = () => ({
  uid: null,
  sc: 'splash',
  arg: {},
  st: [],
  tab: 'obj',
  sf: 'all',
  ma: 0,
  rg: 0,
  openReplies: {},
  ov: null,
  show: {},
  terms: false,
  otp: '',
  pick: null,
  replyTarget: null,
  eint: null,
  esk: null,
  eav: null,
  err: '',
  busy: 0,
  sent: 0,
  done: 0,
});

const F = {};
const S = { ...defaultUI(), me: Api.emptyProfile(), ...seedUserData() };

const Store = {
  loadAccount(acc) {
    const seed = seedUserData();
    S.uid = acc.id;
    S.me = { ...Api.emptyProfile(), ...acc.profile };
    USER_DATA_KEYS.forEach((k) => (S[k] = acc.data && acc.data[k] !== undefined ? acc.data[k] : seed[k]));
    Store.applyTheme();
  },

  clearUser() {
    Object.assign(S, defaultUI(), { me: Api.emptyProfile() }, seedUserData());
    Object.keys(F).forEach((k) => delete F[k]);
    Store.applyTheme();
  },

  applyTheme() {
    document.documentElement.toggleAttribute('data-dark', !!S.dark);
  },

  persist() {
    if (S.uid) {
      const data = {};
      USER_DATA_KEYS.forEach((k) => (data[k] = S[k]));
      Api.save(S.uid, S.me, data);
    }
    const ui = {};
    UI_KEYS.forEach((k) => (ui[k] = S[k]));
    const form = {};
    Object.keys(F).forEach((k) => {
      if (!SECRET_FIELDS.includes(k)) form[k] = F[k];
    });
    ui.F = form;
    Storage.session.set('ui', ui);
  },

  restore() {
    const ui = Storage.session.get('ui');
    if (!ui || !ui.sc) return false;
    UI_KEYS.forEach((k) => {
      if (ui[k] !== undefined) S[k] = ui[k];
    });
    Object.assign(F, ui.F || {});
    const acc = Api.getAccount(S.uid);
    if (acc) Store.loadAccount(acc);
    else S.uid = null;
    return true;
  },
};
