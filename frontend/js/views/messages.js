/* Messages list and chat */

V.msgs = () => {
  const a = S.ma || 0,
    L = P.filter((p) => {
      const C = S.msgs[p.id];
      return !C.del && !S.blocked.includes(p.id) && !!C.a == !!a && (!F.mq || p.n.toLowerCase().includes(F.mq.toLowerCase()));
    }).sort((x, y) => S.msgs[y.id].pin - S.msgs[x.id].pin);
  return appShell(
    `<div class="hd">${logo}<h2 style="text-align:center;margin-bottom:10px">Messages</h2><label class="in"><input data-m="mq" placeholder="search for conversations" value="${e(F.mq)}"><b data-a="rs">search</b></label></div><div class="bd"><div class="tg"><button type="button" class="${a ? '' : 'on'}" data-a="ma" data-k="0">Your chat</button><button type="button" class="${a ? 'on' : ''}" data-a="ma" data-k="1">Archived chat</button></div>${
      L.length
        ? L.map((p) => {
            const C = S.msgs[p.id],
              l = C.m[C.m.length - 1];
            return `<div class="cd" style="position:relative" data-a="chat" data-id="${p.id}">${av(p.av, 44)}<span class="fl"><b>${p.n}${C.pin ? ' 📌' : ''}${C.mute ? ' 🔇' : ''}</b><small>${e(String(l.t).slice(0, 30))}</small></span>${C.un ? `<span class="rt" style="color:var(--v)">+${C.un}</span>` : ''}<button type="button" class="lk" data-a="menu" data-id="${p.id}" style="font-size:22px" aria-label="Options">⋮</button></div>`;
          }).join('')
        : '<div class="cd c" style="color:var(--mu);cursor:default">No conversations</div>'
    }</div>${nav('msg')}`
  );
};

V.chat = () => {
  const p = pp(S.arg.id),
    C = S.msgs[p.id];
  C.un = 0; // opening a chat marks it as read
  return appShell(
    `<div class="hd" style="display:flex;align-items:center;gap:10px;padding-top:16px"><button type="button" class="bk" data-a="back">←</button>${av(p.av, 40)}<div style="flex:1"><b>${p.n}</b><p>${p.on ? 'online now' : 'offline'}</p></div></div><div class="bd" id="cl" style="display:flex;flex-direction:column"><small style="text-align:center;color:var(--mu);margin-bottom:10px">Today</small>${C.m.map((m) => `<div class="bub ${m.me ? 'me' : ''}">${e(m.t)}</div>`).join('')}</div><div class="cm"><input id="ci" placeholder="type a message" aria-label="Message"><button type="button" data-a="send" aria-label="Send">➤</button></div>`
  );
};
