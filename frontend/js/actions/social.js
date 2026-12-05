
const CHAT_REPLIES = ['Sounds great!', 'Perfect, see you then.', 'Let’s plan a session.'];

Object.assign(A, {
  sf(d) {
    S.sf = d.k;
    redraw();
  },
  rs() {
    redraw();
  },

  /* Messages list */
  ma(d) {
    S.ma = +d.k;
    redraw();
  },
  menu(d) {
    ovl('menu', { id: +d.id });
  },
  mact(d) {
    const id = S.ov.id,
      C = S.msgs[id],
      k = d.k;
    if (k == 'blk') {
      if (S.blocked.includes(id)) {
        S.blocked = S.blocked.filter((x) => x != id);
        toast('User unblocked');
      } else {
        S.blocked.push(id);
        toast('User blocked');
      }
    } else if (k == 'un') C.un = 1;
    else C[k] = C[k] ? 0 : 1;
    S.ov = null;
    redraw();
  },
  unblock(d) {
    S.blocked = S.blocked.filter((x) => x != +d.id);
    redraw();
    toast('User unblocked');
  },

  send() {
    const i = $('#ci'),
      t = i.value.trim();
    if (!t) return;
    const id = S.arg.id,
      C = S.msgs[id],
      uid = S.uid;
    C.m.push({ t, me: 1 });
    C.del = 0;
    redraw();
    setTimeout(() => {
      if (S.uid !== uid) return;
      C.m.push({ t: CHAT_REPLIES[C.m.length % 3] });
      if (S.sc == 'chat' && S.arg.id == id) redraw();
      else {
        C.un = (C.un || 0) + 1;
        Store.persist();
      }
    }, 1000);
  },

  rg(d) {
    S.rg = +d.k;
    redraw();
  },
  toggleReplies(d) {
    S.openReplies[d.key] = !S.openReplies[d.key];
    redraw();
  },
  reply(d) {
    F.replyText = '';
    S.err = '';
    S.replyTarget = { k: d.k, id: +d.id, pid: d.pid == null ? null : +d.pid };
    ovl('reply');
  },
  sendreply() {
    const txt = (F.replyText || '').trim();
    if (!txt) {
      S.err = 'Write a reply first';
      return redraw();
    }
    const t = S.replyTarget;
    if (!t) return;
    const r = t.k == 'public' ? (S.pub[t.pid] || [])[t.id] : (t.k == 'given' ? S.given : S.recv)[t.id];
    if (!r) {
      S.err = 'Comment not found';
      return redraw();
    }
    if (!r.replies) r.replies = [];
    r.replies.push({ n: S.me.name || 'MindLend user', av: S.me.av, text: txt });
    S.openReplies[t.k == 'public' ? 'public' + t.pid + t.id : t.k + t.id] = true;
    F.replyText = '';
    S.replyTarget = null;
    S.err = '';
    S.ov = null;
    redraw();
    toast('Reply sent');
  },


  rv(d) {
    const g = S.rg,
      r = (g ? S.given : S.recv)[+d.i];
    F.rvc = g ? r.c : r.replies && r.replies.length ? r.replies[r.replies.length - 1].text : '';
    F.rvr = r.r;
    go('revd', { g, i: +d.i });
  },
  rstar(d) {
    F.rvr = +d.n;
    redraw();
  },
  rsave() {
    const { g, i } = S.arg,
      r = (g ? S.given : S.recv)[i];
    if (g) {
      if (!F.rvr) {
        S.err = 'Choose a rating';
        return redraw();
      }
      r.r = F.rvr;
      r.c = (F.rvc || '').trim();
    } else {
      const txt = (F.rvc || '').trim();
      if (!txt) {
        S.err = 'Write a reply first';
        return redraw();
      }
      if (!r.replies) r.replies = [];
      r.replies.push({ n: S.me.name || 'MindLend user', av: S.me.av, text: txt });
      S.openReplies['received' + i] = true;
    }
    S.err = '';
    toast(g ? 'Comment saved' : 'Reply sent');
    back();
  },
});
