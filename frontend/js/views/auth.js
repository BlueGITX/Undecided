/* Splash, onboarding and authentication screens (frontend-only validation, no real auth). */

V.splash = () =>
  `<div class="dk spl"><div class="lg" role="img" aria-label="MindLend">${['base', 'pL', 'pR', 'br', 'ar', 'mind', 'lend', 'tag'].map((k) => `<img class="ly ${k}" src="${SPL[k]}" alt="">`).join('')}</div></div>`;

V.splash2 = () =>
  `<div class="dk sp2"><i class="rg"></i><i class="rp"></i><img class="ic2" src="${IMG.logo}" alt=""><div class="wm"><b>Mind</b><span>Lend</span></div><div class="tl">SKILLS • CONNECT • PEOPLE</div><div class="dt"><i></i><i></i><i></i></div></div>`;

const OB_PAGES = [
  ['🔁', 'Trade skills,<br>not money', 'Teach what you know — a language, code, music, anything — and learn something new in return.'],
  ['🌍', 'Meet people<br>worldwide', 'Connect with learners and mentors from any country. Language is never a barrier here.'],
  ['💬', 'Chat, learn,<br>grow together', 'Message your match, plan a session, and start exchanging knowledge — all in one place.'],
];

V.ob = () => {
  const i = Math.min(Math.max(+S.arg.i || 0, 0), 2),
    D = OB_PAGES[i];
  return `<div class="dk ob">${logo}<div class="ic">${D[0]}</div><h2>${D[1]}</h2><p>${D[2]}</p><div class="dots">${[0, 1, 2].map((j) => `<i class="${j == i ? 'on' : ''}"></i>`).join('')}</div><button type="button" class="btn" data-a="obn" data-i="${i}">${i < 2 ? 'Next →' : 'Get Started'}</button>${i < 2 ? '<button type="button" class="sk" data-a="welcome">Skip</button>' : '<button type="button" class="sk" style="visibility:hidden" tabindex="-1" aria-hidden="true">Skip</button>'}</div>`;
};

V.welcome = () =>
  `<div class="dk" style="display:flex">${logo}<h2 style="text-align:center;font-weight:500;margin:20px 0">Welcome to MindLend!</h2><div class="cr"><div class="cn">How would you like<br>to continue</div><button type="button" class="btn" data-a="go" data-s="signup">Create an account →</button><button type="button" class="btn o" data-a="go" data-s="signin">I have already an account</button><p class="sm">By continuing, you agree to our<br>Terms and Privacy Policy.</p></div></div>`;

V.signin = () =>
  `<div class="dk" style="display:flex">${logo}<div class="cr"><h2>Sign In 👋</h2>${inp('em', 'you@gmail.com', '✉️', 'email', 0)}${inp('pw', 'Enter your password', '🔒', 'password', 0)}${S.err ? `<div class="er">${S.err}</div>` : ''}<button type="button" class="btn o" data-a="signin"${S.busy ? ' disabled' : ''}>${S.busy ? 'Signing in…' : 'Sign In'}</button><button type="button" class="lk sm" style="color:#fff" data-a="go" data-s="forgot">Forgot Password?</button><p class="sm">Don’t have an account? <button type="button" class="lk" data-a="go" data-s="signup">Sign Up</button></p></div></div>`;

V.forgot = () =>
  `<div class="dk" style="display:flex">${logo}<div class="cr"><button type="button" class="bk" data-a="back">←</button><div class="ib">🔑</div><h2 style="text-align:center">Forgot Password?</h2><div class="lb">EMAIL ADDRESS</div>${inp('fe', 'you@gmail.com', '✉️', 'email', 0)}${S.err ? `<div class="er">${S.err}</div>` : ''}<button type="button" class="btn ${S.sent ? '' : 'o'}" data-a="sendcode">${S.sent ? 'SENT !' : 'SEND THE CODE'}</button><p class="sm">Didn’t receive the email? <button type="button" class="lk" data-a="sendcode">Resend it</button></p></div></div>`;

V.otp = () =>
  `<div class="dk" style="display:flex">${logo}<div class="cr"><button type="button" class="bk" data-a="back">←</button><div class="ib" style="background:#3a1f78;border:1.5px solid #8b5cf6">📬</div><h2 style="text-align:center">Enter OTP</h2><div class="lb" style="text-align:center">WE SENT A 6-DIGIT CODE TO YOUR EMAIL</div><div class="otp">${[0, 1, 2, 3, 4, 5].map((i) => `<input maxlength="1" inputmode="numeric" data-o="${i}" aria-label="Digit ${i + 1}">`).join('')}</div><div class="sm">Demo code (no real email in the prototype): <b style="color:#fff;letter-spacing:.15em">${S.otp || ''}</b></div>${S.err ? `<div class="er" style="text-align:center">${S.err}</div>` : ''}<button type="button" class="btn o" data-a="verify">VERIFY CODE</button><p class="sm">Didn’t receive it? <button type="button" class="lk" data-a="toast" data-t="New code sent">Resend it</button></p></div></div>`;

V.newpw = () =>
  `<div class="dk" style="display:flex">${logo}<div class="cr"><button type="button" class="bk" data-a="back">←</button><div class="ib">🔐</div><h2 style="text-align:center">New Password?</h2><div class="lb">NEW PASSWORD</div>${inp('pw1', 'Min 8 chars', '🔐', 'password', 0)}<div class="lb">CONFIRM PASSWORD</div>${inp('pw2', 'Repeat the password', '🔐', 'password', 0)}${S.err ? `<div class="er">${S.err}</div>` : ''}<button type="button" class="btn ${S.done ? '' : 'o'}" data-a="reset">${S.done ? 'RESET!' : 'RESET PASSWORD'}</button></div></div>`;

V.signup = () => {
  const s = str(F.pw1);
  return `<div class="dk" style="display:flex">${logo}<div class="cr"><h2>Sign Up 👋</h2>${inp('un', 'USERNAME', '👤')}${inp('em', 'EMAIL', '✉️', 'email')}${inp('pw1', 'MIN 8 CHARACTERS', '🔒', 'password')}${inp('pw2', 'CONFIRM PASSWORD', '🔒', 'password')}<div class="str" id="str">${[0, 1, 2, 3].map((i) => `<i style="${i < s ? 'background:' + ['#e0364a', '#f5a623', '#e8d44d', '#43d18d'][Math.max(0, s - 1)] : ''}"></i>`).join('')}</div><div class="ck" data-a="terms"><i class="${S.terms ? 'on' : ''}">${S.terms ? '✓' : ''}</i>I agree to the Terms of Service and Privacy Policy</div>${S.err ? `<div class="er">⚠ ${S.err}</div>` : ''}<button type="button" class="btn" data-a="signup"${S.busy ? ' disabled' : ''}>${S.busy ? 'Creating account…' : 'Next'}</button><p class="sm">Already have an account? <button type="button" class="lk" data-a="go" data-s="signin">Sign in</button></p></div></div>`;
};
