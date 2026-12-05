/* Reviews (received / given) and review detail */

V.reviews = () => {
  const g = S.rg,
    L = g ? S.given : S.recv,
    av2 = (L.reduce((a, b) => a + b.r, 0) / (L.length || 1)).toFixed(1);
  const thread = (r, key) => {
    const rs = r.replies || [],
      open = !!S.openReplies[key];
    return rs.length
      ? `<button type="button" class="reply-toggle" data-a="toggleReplies" data-key="${key}">${rs.length} ${rs.length == 1 ? 'reply' : 'replies'} ${open ? '⌃' : '⌄'}</button>${open ? `<div class="reply-list">${rs.map(replyItem).join('')}</div>` : ''}`
      : '';
  };
  return appShell(
    `<div class="hd"><div class="tp"><div style="flex:1"><h2>Reviews</h2><p>What people are saying</p></div>${logo.replace('Mind<b>Lend</b>', '')}</div><div class="pl"><button type="button" class="on" style="cursor:default">${L.length} total reviews</button><button type="button" class="on" style="cursor:default">★ ${av2} avg rating</button></div></div><div class="bd"><div class="tg"><button type="button" class="${g ? '' : 'on'}" data-a="rg" data-k="0">Received</button><button type="button" class="${g ? 'on' : ''}" data-a="rg" data-k="1">Given</button></div><h3>${g ? 'You give' : 'You got'}</h3>${
      L.length
        ? L.map((r, i) => {
            const p = pp(r.p);
            return `<div class="cd col" style="cursor:default"><div style="display:flex;align-items:center;gap:12px">${av(p.av, 40)}<span class="fl"><b>${p.n}</b><small>${g ? 'Your comment' : 'Their review'} · ${'★'.repeat(r.r)}</small></span></div><p style="margin:8px 0 4px;font-size:14px;line-height:1.45">${e(r.c) || 'No comment yet'}</p>${thread(r, (g ? 'given' : 'received') + i)}<button type="button" class="btn o" style="width:auto;align-self:flex-start;padding:6px 14px;margin-top:2px" data-a="reply" data-k="${g ? 'given' : 'received'}" data-id="${i}">Reply</button></div>`;
          }).join('')
        : '<div class="cd c" style="color:var(--mu);cursor:default">No reviews yet</div>'
    }</div>${nav('rev')}`
  );
};

V.revd = () => {
  const { g, i } = S.arg,
    r = (g ? S.given : S.recv)[i],
    p = pp(r.p),
    rt = F.rvr ?? r.r;
  return appShell(
    `<div class="pf"><button type="button" class="bk" data-a="back">←</button>${av(p.av, 84)}<h1 style="font-size:24px">${p.n}</h1><p>${g ? 'Your review' : 'Review you received'}</p></div><div class="bd"><div class="stars" style="margin-bottom:14px">${[1, 2, 3, 4, 5].map((n) => `<span class="${n <= rt ? 'on' : ''}" ${g ? `data-a="rstar" data-n="${n}"` : ''}>★</span>`).join('')}</div>${g ? '' : `<div class="cd col" style="cursor:default"><small>${p.n} wrote</small><div style="font-size:15px;margin-top:4px">${e(r.c) || 'No comment'}</div>${(r.replies || []).map(replyItem).join('')}</div>`}<div class="lb" style="margin:8px 0 6px">${g ? 'YOUR COMMENT' : 'YOUR REPLY'}</div><textarea class="fld" data-m="rvc" rows="5" placeholder="${g ? 'Write a comment' : 'Write a reply'}">${e(F.rvc)}</textarea>${S.err ? `<div class="er" style="margin-bottom:8px">${S.err}</div>` : ''}<button type="button" class="btn" data-a="rsave">${g ? 'Save comment' : 'Send reply'}</button></div>`
  );
};
