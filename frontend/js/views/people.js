/* Search and other people's profiles */

V.search = () => {
    const q = (F.q || '').toLowerCase(),
        f = S.sf || 'all',
        L = P.filter((p) => (!q || (p.n + p.sk).toLowerCase().includes(q)) && (f == 'all' || (f == 'top' && p.r >= 4.7) || (f == 'on' && p.on)));
    return appShell(
        `<div class="hd">${logo}<h2 style="margin:4px 0 10px">Search</h2><label class="in"><input data-m="q" id="qi" placeholder="Search skills, or person" value="${e(F.q)}"><b data-a="rs">search</b></label><div class="pl">${[
            ['all', 'all'],
            ['top', 'top rated'],
            ['on', 'online now'],
        ]
            .map(([k, l]) => `<button type="button" class="${f == k ? 'on' : ''}" data-a="sf" data-k="${k}">${l}</button>`)
            .join(
                ''
            )}</div></div><div class="bd"><p style="font-size:13px;margin-bottom:10px;color:var(--mu)">${L.length} person found</p>${L.map((p) => `<button type="button" class="cd" data-a="user" data-id="${p.id}">${av(p.av, 44)}<span class="fl"><b>${p.n}</b><small>${p.sk}</small><small>★ ${p.r} star${p.on ? ' · online' : ''}</small></span></button>`).join('')}</div>${nav('search')}`
    );
};

/* Public reviews & comments on a person's profile */
function publicReviews(p) {
    const list = S.pub[p.id] || [];
    return `<h3 style="margin:22px 0 10px;flex-wrap:wrap;gap:2px 10px"><span>People’s reviews &amp; comments</span><small style="font:13px Inter,system-ui,sans-serif;color:var(--mu)">★ ${p.r} · ${list.length} comments</small></h3>${list
        .map((r, i) => {
            const b = pp(r.b),
                rs = r.replies || [],
                key = 'public' + p.id + i,
                open = !!S.openReplies[key];
            return `<div class="rvc"><div class="t">${av(b.av, 36)}<div class="fl" style="flex:1"><b style="font-size:14px">${b.n}</b><div class="rt" style="font-size:12px">${'★'.repeat(r.r)}<span style="color:var(--mu);font-weight:400"> · ${r.s}</span></div></div></div><p>${e(r.c)}</p>${rs.length ? `<button type="button" class="reply-toggle" data-a="toggleReplies" data-key="${key}">${rs.length} ${rs.length == 1 ? 'reply' : 'replies'} ${open ? '⌃' : '⌄'}</button>${open ? `<div class="reply-list">${rs.map(replyItem).join('')}</div>` : ''}` : ''}<button type="button" class="btn o" style="width:auto;padding:6px 14px;margin-top:2px" data-a="reply" data-k="public" data-pid="${p.id}" data-id="${i}">Reply</button></div>`;
        })
        .join('')}`;
}

V.user = () => {
    const p = pp(S.arg.id),
        R = S.req[p.id];
    return appShell(
        `<div class="pf"><button type="button" class="bk" data-a="back">←</button><button type="button" class="st ${S.fav[p.id] ? 'on' : ''}" data-a="fav" data-id="${p.id}" aria-label="Favourite">★</button>${av(p.av, 110)}<h1>${p.n}</h1><p class="em">✉ ${p.n
            .split(' ')[0]
            .toLowerCase()
            .normalize('NFD')
            .replace(/[^a-z]/g, '')}@gmail.com</p><p class="rtp">★ ${p.r} rating · 12 reviews</p></div><div class="bd">${ABOUT(
            [
                ['Skill', p.sk],
                ['Hobby', p.hb],
                ['Gender', p.g],
                ['Age', p.a],
                ['Location', p.l],
                ['Reviews', p.r + ' ★ (12)'],
            ],
            'ab-c'
        )}<div style="display:flex;gap:12px;margin-top:20px"><button type="button" class="btn o" data-a="chat" data-id="${p.id}">Message</button><button type="button" class="btn ${R ? 'g' : ''}" data-a="request" data-id="${p.id}">${R == 'acc' ? 'Add to the session' : R == 'dec' ? 'Declined' : R ? 'Requested ✓' : 'To request'}</button></div>${publicReviews(p)}</div>`
    );
};