/* Help & support: FAQ list, FAQ answer, contact support */

V.help = () =>
  appShell(
    `<div class="pf" style="text-align:left;padding-bottom:6px"><button type="button" class="bk" data-a="back">←</button><h1 style="font-size:26px;margin:38px 0 4px;line-height:1.15">How can we help you today?</h1><p>Pick a question to get a quick answer.</p></div><div class="bd">${FAQ.map((f, i) => `<button type="button" class="cd" data-a="faq" data-i="${i}"><i class="ico">${f[0]}</i><span class="fl"><b>${f[1]}</b></span><span style="color:var(--mu);font-size:22px">›</span></button>`).join('')}<div class="cd col" style="cursor:default;text-align:center;margin-top:6px"><b>Still need help?</b><small style="margin-bottom:10px">We usually reply within a day.</small><button type="button" class="btn o" data-a="go" data-s="support">Contact support</button></div></div>`
  );

V.faq = () => {
  const i = Math.min(Math.max(+S.arg.i || 0, 0), FAQ.length - 1),
    f = FAQ[i];
  return appShell(
    `<div class="pf" style="text-align:left;padding-bottom:6px"><button type="button" class="bk" data-a="back">←</button><i class="ico" style="width:46px;height:46px;font-size:24px;margin-top:36px">${f[0]}</i><h1 style="font-size:24px;margin:10px 0 0;line-height:1.2">${f[1]}</h1></div><div class="bd"><div class="cd col" style="cursor:default"><p style="font-size:15px;line-height:1.55">${f[2]}</p></div><div class="lb" style="margin:14px 0 8px">WAS THIS HELPFUL?</div><div style="display:flex;gap:10px"><button type="button" class="btn o" data-a="toast" data-t="Thanks for your feedback">👍 Yes</button><button type="button" class="btn o" data-a="toast" data-t="We’ll improve this answer">👎 No</button></div><h3 style="margin:22px 0 10px;font-size:15px">Other questions</h3>${FAQ.map((g, j) => (j == i ? '' : `<div class="rowl" data-a="faq" data-i="${j}"><i class="ico">${g[0]}</i><em>${g[1]}</em><span>›</span></div>`)).join('')}</div>`
  );
};

const SUPPORT_TYPES = ['Account / Sign in', 'Profile / Setup', 'Sessions / Matching', 'Messages', 'Bug report', 'Other'];

V.support = () =>
  appShell(
    `<div class="pf" style="text-align:left;padding-bottom:6px"><button type="button" class="bk" data-a="back">←</button><h1 style="font-size:26px;margin:38px 0 4px;line-height:1.15">Contact support</h1><p>Tell us what went wrong and we’ll help.</p></div><div class="bd"><div class="cd col" style="cursor:default"><div class="lb">ISSUE TYPE</div><select class="fld" data-m="supType"><option value="">Choose an issue</option>${SUPPORT_TYPES.map((t) => `<option${F.supType == t ? ' selected' : ''}>${t}</option>`).join('')}</select><div class="lb" style="margin-top:14px">SUBJECT</div><input class="fld" data-m="supSubject" placeholder="Short description" value="${e(F.supSubject)}"><div class="lb" style="margin-top:14px">MESSAGE</div><textarea class="fld" data-m="supMessage" rows="6" placeholder="Describe what happened, including the steps if you can.">${e(F.supMessage)}</textarea>${S.err ? `<div class="er" style="margin-top:8px">⚠ ${S.err}</div>` : ''}<button type="button" class="btn" style="margin-top:12px" data-a="supportSend">Send message</button></div><div class="cd col" style="cursor:default;margin-top:10px"><b>Other ways to get help</b><small>Support email: support@mindlend.com</small><small>Typical response time: within 1 business day</small></div></div>`
  );
