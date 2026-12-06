/* Modal overlays (rendered on top of the current screen; S.ov = { k, ...params }) */

Object.assign(OV, {
  canc: () =>
    `<div class="md"><h3>Cancel this session?</h3><p style="font-size:13px;color:var(--mu)">It will be removed and won’t appear in your reviews.</p><div class="row"><button type="button" class="btn r" data-a="cancyes">Yes, cancel</button><button type="button" class="btn o" data-a="cl">Keep it</button></div></div>`,
  ask: () =>
    `<div class="md"><h3>Are you sure to sign out?</h3><div class="row"><button type="button" class="btn r" data-a="out">Yes</button><button type="button" class="btn o" data-a="cl">No</button></div></div>`,
  fin: () =>
    `<div class="md"><h3>Are you sure to finish?</h3><div class="row"><button type="button" class="btn" data-a="finyes">Yes</button><button type="button" class="btn o" data-a="cl">No</button></div></div>`,
  reply: () =>
    `<div class="md"><h3>Reply to comment</h3><textarea class="fld" rows="4" data-m="replyText" placeholder="Write a reply">${e(F.replyText)}</textarea>${S.err ? `<div class="er" style="margin-bottom:8px">${S.err}</div>` : ''}<div class="row"><button type="button" class="btn" data-a="sendreply">Reply</button><button type="button" class="btn o" data-a="cl">Cancel</button></div></div>`,
  thx: () => `<div class="md"><h3>Thank you !</h3><button type="button" class="btn o" data-a="cl">Close</button></div>`,
  fdone: () => `<div class="md"><h3>Session finished, thank you!</h3><button type="button" class="btn o" data-a="cl">Close</button></div>`,
  menu: () => {
    const C = S.msgs[S.ov.id];
    return `<div class="md" style="text-align:left;padding:10px">${[
      ['un', 'mark as unread'],
      ['pin', C.pin ? 'unpin' : 'pin'],
      ['mute', C.mute ? 'unmute' : 'mute'],
      ['a', C.a ? 'unarchive' : 'archive'],
      ['del', 'delete'],
      ['blk', S.blocked.includes(S.ov.id) ? 'unblock' : 'block'],
    ]
      .map(
        ([k, l]) =>
          `<button type="button" class="lk" style="display:block;width:100%;text-align:left;padding:11px 14px" data-a="mact" data-k="${k}">${l}</button>`
      )
      .join('')}</div>`;
  },
});
