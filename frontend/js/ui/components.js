
const logo = `<div class="br"><img src="${IMG.logo}" alt=""><span>Mind<b>Lend</b></span></div>`;

const inp = (k, ph, ic, t = 'text', d = 1) =>
  `<label class="in ${d ? 'd' : ''}"><span>${ic}</span><input data-m="${k}" type="${t == 'password' && S.show[k] ? 'text' : t}" placeholder="${ph}" value="${e(F[k])}" name="x_${k}" autocomplete="${t == 'password' ? 'new-password' : 'nope'}">${t == 'password' ? `<b data-a="eye" data-k="${k}">${S.show[k] ? 'HIDE' : 'SHOW'}</b>` : ''}</label>`;

const ABOUT = (rows, cls = '') =>
  `<div class="cd col${cls ? ' ' + cls : ''}" style="cursor:default"><h3>About me</h3>${rows.map(([k, v]) => `<div style="font-size:14px;margin:3px 0"><span style="color:var(--mu)">${k}:</span> ${e(v) || '—'}</div>`).join('')}</div>`;

const NAV_TABS = [
  ['home', 'Home'],
  ['search', 'Search'],
  ['msg', 'Messages'],
  ['rev', 'Reviews'],
  ['profile', 'Profile'],
];
const nav = (a) =>
  `<div class="tb">${NAV_TABS.map(([k, l], i) => `<button type="button" class="${a == k ? 'on' : ''}" data-a="tab" data-k="${k}"><img src="${IMG.n[i]}" alt="">${l}</button>`).join('')}</div>`;

const person = (p) =>
  `<button type="button" class="cd" data-a="user" data-id="${p.id}">${av(p.av, 46)}<span class="fl"><b>${p.n}</b><small>${p.sk} · ${p.hb}</small></span><span class="rt">★ ${p.r}</span></button>`;

const head = (tab) =>
  `<div class="hd"><div class="tp">${logo}<button type="button" class="ibn" data-a="notif" aria-label="Notifications">🔔<s></s></button><button type="button" class="ibn" data-a="tab" data-k="profile" style="padding:0;background:none">${me()}</button></div><h1>Hello, ${e(S.me.name)} !</h1><p>Let’s connect&amp;share</p>${
    tab
      ? `<div class="pl">${[
          ['obj', 'My objectives'],
          ['ses', 'Session'],
          ['rate', 'To rate'],
        ]
          .map(([k, l]) => `<button type="button" class="${tab == k ? 'on' : ''}" data-a="htab" data-k="${k}">${l}</button>`)
          .join('')}</div>`
      : ''
  }</div>`;

const replyItem = (x) => `<div class="rpl"><div class="t">${av(x.av, 30)}<div><b>${e(x.n)}</b><small>Reply</small></div></div><p>${e(x.text)}</p></div>`;

const appShell = (inner) => `<div class="app" style="display:flex;flex:1;flex-direction:column;height:100%">${inner}</div>`;

const V = {};
const OV = {};
const A = {};
