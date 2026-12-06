/* My profile, Edit profile, Privacy & security, Blocked accounts, Change password */

V.profile = () => {
    const n = S.recv.length,
        av2 = (S.recv.reduce((a, b) => a + b.r, 0) / (n || 1)).toFixed(1),
        ss = S.given.length + S.fin.length,
        M = S.me;
    return appShell(
        `<div class="pf2"><h2>Profile</h2><button type="button" class="btn o" style="position:absolute;right:16px;top:12px;width:auto;padding:5px 18px" data-a="go" data-s="edit">Edit</button><span class="rg">${av(M.av, 96)}</span><h1>${e(M.name)}</h1><p>@${e(M.user || 'username')}</p><p class="em">✉ ${e(M.em || 'add your email in Edit')}</p></div><div class="bd" style="padding-top:4px"><div class="stt"><div><b>★ ${av2}</b><small>Rating</small></div><div><b>${ss}</b><small>Sessions</small></div><div><b>${n}</b><small>Reviews</small></div></div>${ABOUT(
            [
                ['Skill', M.skills.join(' / ')],
                ['Hobby', [...new Set([M.hobby, ...M.ints].filter(Boolean))].join(' / ')],
                ['Gender', M.gender],
                ['Age', M.age],
                ['Location', M.loc],
                ['Reviews', av2 + ' ★ (' + n + ')'],
            ]
        )}<div class="cd col" style="cursor:default;padding-top:4px;padding-bottom:4px"><div class="rowl nb"><i class="ico">🌙</i><em>Dark mode</em><button type="button" class="sw ${S.dark ? 'on' : ''}" data-a="sw" data-k="dark" aria-label="Dark mode"></button></div><div class="rowl"><i class="ico">🔔</i><em>Push notifications</em><button type="button" class="sw ${S.push ? 'on' : ''}" data-a="sw" data-k="push" aria-label="Push notifications"></button></div><div class="rowl" data-a="go" data-s="privacy"><i class="ico">🔒</i><em>Privacy &amp; security</em><span>›</span></div><div class="rowl" data-a="go" data-s="help"><i class="ico">💬</i><em>Help &amp; support</em><span>›</span></div></div><button type="button" class="btn r so" data-a="ask">Sign out</button></div>${nav('profile')}`
    );
};

/* Edit profile — works on a draft (F.e* fields + S.eint / S.esk) until "Save changes" */
V.edit = () => {
    const M = S.me,
        sel = S.eint || (S.eint = [...M.ints]),
        skills = S.esk || (S.esk = [...M.skills]),
        q = (F.eiq || '').trim(),
        sq = (F.esq || '').trim(),
        ql = q.toLowerCase(),
        sql = sq.toLowerCase(),
        sg = INT2.filter((c) => !sel.includes(c) && (!ql || c.toLowerCase().includes(ql))).slice(0, 8),
        ss = SKILL2.filter((c) => !skills.includes(c) && (!sql || c.toLowerCase().includes(sql))).slice(0, 8),
        can = q && ![...INT2, ...sel].some((c) => c.toLowerCase() == ql),
        scan = sq && ![...SKILL2, ...skills].some((c) => c.toLowerCase() == sql);
    const skillBlk = `<div class="lb" style="color:var(--mu);margin:6px 0 6px">SKILLS I CAN TEACH</div><div class="cd col" style="cursor:default;gap:10px"><div>${skills.map((c) => `<button type="button" class="chp on" data-a="skrem" data-c="${e(c)}">${e(c)} ✕</button>`).join('') || '<small>Nothing selected yet</small>'}</div><label class="in"><span>🔎</span><input data-m="esq" id="esq" placeholder="Search skills" value="${e(F.esq)}" autocomplete="nope"></label><div>${ss.map((c) => `<button type="button" class="chp" data-a="skadd" data-c="${e(c)}">+ ${e(c)}</button>`).join('')}${scan ? `<button type="button" class="chp" data-a="skadd" data-c="${e(sq)}">+ Add “${e(sq)}”</button>` : ''}${!ss.length && !scan ? '<small>No more suggestions</small>' : ''}</div></div>`;
    const intBlk = `<div class="lb" style="color:var(--mu);margin:14px 0 6px">INTERESTS</div><div class="cd col" style="cursor:default;gap:10px"><div>${sel.map((c) => `<button type="button" class="chp on" data-a="erem" data-c="${e(c)}" aria-label="Remove ${e(c)}">${e(c)} ✕</button>`).join('') || '<small>Nothing selected yet</small>'}</div><label class="in"><span>🔎</span><input data-m="eiq" id="eiq" placeholder="Search or type a new interest" value="${e(F.eiq)}" autocomplete="nope"></label><div>${sg.map((c) => `<button type="button" class="chp" data-a="eadd" data-c="${e(c)}">+ ${e(c)}</button>`).join('')}${can ? `<button type="button" class="chp" data-a="eadd" data-c="${e(q)}">+ Add “${e(q)}”</button>` : ''}${!sg.length && !can ? '<small>No more suggestions</small>' : ''}</div></div>`;
    const avSel = S.eav ?? M.av;
    return appShell(
        `<div class="pf"><button type="button" class="bk" data-a="eback">←</button>${av(avSel, 84)}<h1 style="font-size:24px">Edit Profile 👋</h1></div><div class="bd"><input class="fld" data-m="en" placeholder="FULL NAME" value="${e(F.en ?? M.name)}"><input class="fld" data-m="eu" placeholder="USERNAME" value="${e(F.eu ?? M.user)}"><input class="fld" data-m="ee" placeholder="EMAIL" value="${e(F.ee ?? M.em)}"><div class="row" style="gap:8px"><input class="fld" data-m="eage" type="number" min="13" max="120" placeholder="AGE" value="${e(F.eage ?? M.age)}"><select class="fld" data-m="egender"><option value="">GENDER</option>${['Female', 'Male', 'Non-binary', 'Prefer not to say'].map((g) => `<option ${(F.egender ?? M.gender) == g ? 'selected' : ''}>${g}</option>`).join('')}</select></div><input class="fld" data-m="el" placeholder="LOCATION" value="${e(F.el ?? M.loc)}"><input class="fld" data-m="ehobby" placeholder="HOBBY" value="${e(F.ehobby ?? M.hobby)}">${skillBlk}${intBlk}<div class="lb" style="color:var(--mu);margin:14px 0 6px">PROFILE PICTURE</div><div class="pk" style="background:var(--l)">${Array.from({ length: 20 }, (_, i) => `<span data-a="epick" data-i="${i}">${av(i, 40, avSel == i ? 's' : '')}</span>`).join('')}</div><button type="button" class="btn" style="margin-top:16px" data-a="save">Save changes</button></div>`
    );
};

V.privacy = () =>
    appShell(
        `<div class="pf" style="padding-bottom:6px"><button type="button" class="bk" data-a="back">←</button><h1 style="font-size:24px;margin-top:4px">Privacy &amp; security</h1></div><div class="bd"><div class="cd col" style="cursor:default"><h3>Privacy</h3>${[
            ['online', 'Show when I’m online'],
            ['loc', 'Show my location'],
            ['prof', 'Public profile'],
        ]
            .map(
                ([k, l]) =>
                    `<div style="display:flex;justify-content:space-between;align-items:center;margin:7px 0">${l}<button type="button" class="sw ${S.pv[k] ? 'on' : ''}" data-a="pv" data-k="${k}" aria-label="${l}"></button></div>`
            )
            .join(
                ''
            )}</div><div class="cd col" style="cursor:default;padding-top:4px;padding-bottom:4px"><div class="rowl nb" data-a="go" data-s="blocked"><i class="ico">🚫</i><em>Blocked accounts</em><span>›</span></div><div class="rowl" data-a="go" data-s="chpw"><i class="ico">🔑</i><em>Change password</em><span>›</span></div></div></div>`
    );

V.blocked = () =>
    appShell(
        `<div class="pf" style="padding-bottom:6px"><button type="button" class="bk" data-a="back">←</button><h1 style="font-size:24px;margin-top:4px">Blocked accounts</h1><p>Accounts you have blocked</p></div><div class="bd">${
            S.blocked.length
                ? `<div class="cd col" style="cursor:default;padding-top:4px;padding-bottom:4px">${S.blocked
                    .map((id) => {
                        const p = pp(id);
                        return p
                            ? `<div class="rowl nb"><span style="display:flex;align-items:center;gap:10px;flex:1">${av(p.av, 40)}<span><b>${e(p.n)}</b><small>@${e(p.n.toLowerCase().replace(/[^a-z0-9]+/g, ''))}</small></span></span><button type="button" class="btn o" style="width:auto;padding:6px 12px" data-a="unblock" data-id="${p.id}">Unblock</button></div>`
                            : '';
                    })
                    .join('')}</div>`
                : `<div class="cd c" style="color:var(--mu);cursor:default">No blocked accounts</div>`
        }</div>`
    );

V.chpw = () =>
    appShell(
        `<div class="pf" style="padding-bottom:6px"><button type="button" class="bk" data-a="back">←</button><h1 style="font-size:24px;margin-top:4px">Change password</h1></div><div class="bd"><div class="lb" style="margin-bottom:6px">CURRENT PASSWORD</div>${inp('cp0', 'Enter current password', '🔒', 'password', 0)}<div class="lb" style="margin:14px 0 6px">NEW PASSWORD</div>${inp('cp1', 'Min 8 chars', '🔐', 'password', 0)}<div class="lb" style="margin:14px 0 6px">CONFIRM NEW PASSWORD</div>${inp('cp2', 'Repeat the new password', '🔐', 'password', 0)}<p class="hint" style="margin:10px 0">Use at least 8 characters with letters and a number.</p>${S.err ? `<div class="er" style="margin-bottom:10px">${S.err}</div>` : ''}<button type="button" class="btn" data-a="chpw">Update password</button></div>`
    );