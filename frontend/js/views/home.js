/* Home (My objectives / Session / To rate) and Notifications */

function homeObjectives(A_) {
  if (A_.all == 'p') return `<h3>Recommend for you<button type="button" data-a="all" data-k="">back</button></h3>${P.map(person).join('')}`;
  if (A_.all == 's')
    return `<h3>Discover something new<button type="button" data-a="all" data-k="">back</button></h3>${SK.map((s) => `<button type="button" class="cd c" data-a="skill" data-s="${s}">${s}</button>`).join('')}`;
  return `<h3>Recommend for you<button type="button" data-a="all" data-k="p">See All</button></h3>${P.slice(0, 3).map(person).join('')}<h3 style="margin-top:8px">Discover something new<button type="button" data-a="all" data-k="s">See All</button></h3>${SK.slice(
    0,
    3
  )
    .map((s) => `<button type="button" class="cd c" data-a="skill" data-s="${s}">${s}</button>`)
    .join('')}`;
}

function homeSessions(A_) {
  if (A_.add)
    return `<h3>Add session:</h3><input class="fld" data-m="sw" placeholder="Account : with who" value="${e(F.sw)}" list="pl"><datalist id="pl">${P.map((p) => `<option>${p.n}`).join('')}</datalist><input class="fld" data-m="ss" placeholder="Learning for : subject" value="${e(F.ss)}"><div class="lb2">Study time</div><div class="tp"><label>From<input class="fld" type="time" data-m="t1" value="${e(F.t1)}"></label><label>To<input class="fld" type="time" data-m="t2" value="${e(F.t2)}"></label></div><div class="lb2">Days</div><div class="tp"><label>From<input class="fld" type="date" data-m="d1" value="${e(F.d1)}"></label><label>To<input class="fld" type="date" data-m="d2" value="${e(F.d2)}"></label></div>${S.err ? `<div class="er" style="margin-bottom:8px">${S.err}</div>` : ''}<button type="button" class="btn" data-a="addses">Add</button>`;
  return `<h3>Started sessions :</h3>${
    S.ses.length
      ? S.ses
          .map(
            (s, i) =>
              `<div class="cd col"><div style="display:flex;gap:10px;align-items:center">${av(pp(s.p)?.av, 40)}<div><b>${e(s.n)}</b><small>Learning for : ${e(s.s)}</small></div></div><small>Study time: ${e(s.t) || '—'}</small><small>${e(s.d) || ''}</small><div style="display:flex;gap:8px;margin-top:10px"><button type="button" class="btn o" style="padding:9px;font-size:13px" data-a="chat" data-id="${s.p}">Start the chat</button><button type="button" class="btn" style="padding:9px;font-size:13px" data-a="fin" data-i="${i}">Finish the session</button></div><button type="button" class="sk" style="color:#e0364a;margin:10px auto 0" data-a="canc" data-i="${i}">Cancel session</button></div>`
          )
          .join('')
      : '<div class="cd c" style="color:var(--mu);cursor:default">No session started</div>'
  }<h3 style="margin-top:6px">Add sessions:</h3><button type="button" class="cd c" style="font-size:28px" data-a="addopen" aria-label="Add session">+</button>`;
}

/* Every finished session can be rated (comment drafts are keyed by the session's stable key f.k) */
function homeToRate() {
  return `<h3>Finished sessions</h3>${
    S.fin.length
      ? S.fin
          .map((f, i) => {
            const p = pp(f.p);
            return `<div class="cd col" style="cursor:default"><div style="display:flex;gap:10px;align-items:center;justify-content:center"><b style="font-size:17px">${p.n}</b></div><div class="stars">${[1, 2, 3, 4, 5].map((n) => `<span class="${n <= (f.r || 0) ? 'on' : ''}" data-a="star" data-i="${i}" data-n="${n}">★</span>`).join('')}</div><textarea class="fld" data-m="rc${f.k}" rows="2" placeholder="Write a comment" style="margin:10px 0">${e(F['rc' + f.k])}</textarea><button type="button" class="btn" data-a="rate" data-i="${i}">Send review</button></div>`;
          })
          .join('')
      : '<div class="cd c" style="color:var(--mu);cursor:default">Nothing to rate yet</div>'
  }`;
}

V.home = () => {
  const t = S.tab,
    A_ = S.arg || {};
  const b = t == 'ses' ? homeSessions(A_) : t == 'rate' ? homeToRate() : homeObjectives(A_);
  return appShell(`${head(t)}<div class="bd">${b}</div>${nav('home')}`);
};

V.notif = () =>
  appShell(
    `<div class="hd" style="padding-top:16px"><button type="button" class="bk" style="font:700 26px Outfit,Inter,sans-serif" data-a="back">← Notifications</button></div><div class="bd"><button type="button" class="cd" data-a="chat" data-id="1"><span class="fl">Alex sent you msg</span><s style="width:9px;height:9px;border-radius:50%;background:var(--v)"></s></button><div class="cd col" style="cursor:default"><span>Your session with Alex starts in 30 minutes</span></div><div class="cd col" style="cursor:default"><span>This person sent you the request to swap</span><div style="display:flex;gap:8px;margin-top:8px;align-items:center"><button type="button" class="lk" style="color:var(--v)" data-a="user" data-id="5">${av(5, 32)} Lukas Weber</button><span style="flex:1"></span>${S.req[5] == 'dec' ? '<small>Declined</small>' : S.req[5] == 'acc' ? '<small>Accepted ✓</small>' : '<button type="button" class="btn" style="width:auto;padding:7px 12px;font-size:12px" data-a="nacc">Accept</button><button type="button" class="btn o" style="width:auto;padding:7px 12px;font-size:12px" data-a="ndec">Decline</button>'}</div></div></div>`
  );
