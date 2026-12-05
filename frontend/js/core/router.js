
const AUTH_SCREENS = ['splash', 'splash2', 'ob', 'welcome', 'signin', 'signup', 'forgot', 'otp', 'newpw'];
const ON_ENTER = {}; // per-screen hooks run when navigating to a screen (filled by actions)

const TABOF = {
  home: 'home',
  notif: 'home',
  search: 'search',
  user: 'search',
  msgs: 'msg',
  chat: 'msg',
  reviews: 'rev',
  revd: 'rev',
  profile: 'profile',
  edit: 'profile',
  privacy: 'profile',
  blocked: 'profile',
  chpw: 'profile',
  help: 'profile',
  faq: 'profile',
  support: 'profile',
};

function guard(sc) {
  if (!V[sc]) return S.uid ? 'home' : 'welcome';
  if (!AUTH_SCREENS.includes(sc) && !S.uid) return 'signin';
  return sc;
}

function render() {
  S.sc = guard(S.sc);
  let h;
  try {
    h = V[S.sc]();
  } catch (err) {
    console.warn('[MindLend] could not render "' + S.sc + '", falling back', err);
    S.sc = S.uid ? 'home' : 'welcome';
    S.arg = {};
    S.ov = null;
    S.st = [];
    h = V[S.sc]();
  }
  if (S.ov && OV[S.ov.k]) {
    try {
      h += `<div class="dim" data-a="cl">${OV[S.ov.k]()}</div>`;
    } catch (err) {
      S.ov = null;
    }
  } else S.ov = null;
  return h;
}

function draw() {
  const v = $('#v');
  const h = render();
  v.style.animation = 'none';
  void v.offsetWidth;
  v.style.animation = '';
  v.innerHTML = h;
  const c = $('#cl');
  if (c) c.scrollTop = c.scrollHeight;
  Store.persist();
}

function redraw() {
  const v = $('#v'),
    y = (v.querySelector('.bd') || {}).scrollTop;
  v.style.animation = 'none';
  v.innerHTML = render();
  const b = v.querySelector('.bd');
  if (b && y) b.scrollTop = y;
  const c = $('#cl');
  if (c) c.scrollTop = c.scrollHeight;
  Store.persist();
}

function go(sc, a = {}, push = 1) {
  S.err = '';
  S.sent = 0;
  if (push) S.st.push([S.sc, S.arg]);
  S.sc = sc;
  S.arg = a;
  S.ov = null;
  if (ON_ENTER[sc]) ON_ENTER[sc]();
  draw();
}

function back() {
  const t = S.st.pop();
  if (t) {
    S.err = '';
    S.sc = t[0];
    S.arg = t[1];
    S.ov = null;
    draw();
  }
}

const ovl = (k, x = {}) => {
  S.ov = { k, ...x };
  redraw();
};

function syncSB() {
  const v = $('#v'),
    r = v && v.firstElementChild,
    show = !!(r && r.classList.contains('app'));
  $('#ph').classList.toggle('has-sb', show);
  if (!show) return;
  const k = TABOF[S.sc];
  document.querySelectorAll('#sb nav button').forEach((b) => b.classList.toggle('on', b.dataset.k === k));
  $('#sbu').innerHTML =
    `${av(S.me.av, 40)}<div class="sb-name"><b>${e(S.me.name)}</b><small>${e(S.me.em || '')}</small></div><button type="button" class="sb-out" data-a="ask" title="Sign out" aria-label="Sign out">⎋</button>`;
}
