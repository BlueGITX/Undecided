
const SETUP_ERRORS = {
  interests: 'Select at least one skill or use Skip for now',
  photo: 'Select at least one interest or use Skip for now',
  about: 'Choose a profile picture or use Skip for now',
  role: 'Enter your date of birth, gender and location to continue',
};

function startSession(account) {
  Store.loadAccount(account);
  SECRET_FIELDS.forEach((k) => delete F[k]);
  S.show = {};
}

Object.assign(A, {
  noop() {},

  cl() {
    S.ov = null;
    S.err = '';
    redraw();
  },

  back() {
    back();
  },

  toast(d) {
    toast(d.t);
  },

  go(d) {
    S.err = '';
    S.sent = 0;

    const s = d.s;

    const blocked =
      (s == 'interests' && S.sc == 'skills' && !S.me.skills.length) ||
      (s == 'photo' && S.sc == 'interests' && !S.me.ints.length) ||
      (s == 'about' && S.sc == 'photo' && S.pick == null) ||
      (s == 'role' && S.sc == 'about' && !(F.dob && F.g && String(F.loc || '').trim()));

    if (blocked) {
      S.err = SETUP_ERRORS[s];
      return redraw();
    }

    if (s == 'role' && S.sc == 'about' && !ageFrom(F.dob)) {
      S.err = 'Enter a valid date of birth';
      return redraw();
    }

    go(s, {}, s != 'signin' && s != 'welcome');
  },

  skip(d) {
    S.err = '';
    go(d.s, {}, d.s != 'signin' && d.s != 'welcome');
  },

  welcome() {
    go('welcome', {}, 0);
  },

  obn(d) {
    +d.i < 2
      ? go('ob', { i: +d.i + 1 }, 0)
      : go('welcome', {}, 0);
  },

  eye(d) {
    S.show[d.k] = !S.show[d.k];
    redraw();
  },

  terms() {
    S.terms = !S.terms;
    redraw();
  },

  // ==========================================
  // SIGN IN
  // ==========================================

  async signin() {
    const em = String(F.em || '')
        .trim()
        .toLowerCase(),
      pw = String(F.pw || '');

    if (!Api.isValidEmail(em)) {
      S.err = 'Enter a valid email address';
    } else if (!pw) {
      S.err = 'Enter your password';
    } else {
      if (S.busy) return;

      const sc = S.sc;

      S.busy = 1;
      S.err = '';
      redraw();

      const r = await Api.signIn(em, pw);

      S.busy = 0;

      if (S.sc !== sc) return;

      if (!r.ok) {
        S.err = r.error;
      } else {
        startSession(r.account);

        if (!S.me.user) {
          S.me.user = em.split('@')[0];
        }

        if (S.me.name === 'Name') {
          S.me.name = S.me.user;
        }

        if (S.me.av == null) {
          S.me.av = 0;
        }

        S.err = '';
        S.st = [];
        S.tab = 'obj';
        S.sc = 'home';
        S.arg = {};
        S.ov = null;

        draw();
        return;
      }
    }

    redraw();
  },

  // ==========================================
  // SIGN UP
  // ==========================================

  async signup() {
    const em = String(F.em || '')
        .trim()
        .toLowerCase(),
      un = String(F.un || '').trim();

    if (!un || !Api.isValidEmail(em)) {
      S.err = 'Enter a username and a valid email';
    } else if (Api.accountExists(em)) {
      S.err = 'You have an account already!';
    } else if (!S.terms) {
      S.err = 'Please accept the Terms';
    } else if (
      String(F.pw1 || '') !== String(F.pw2 || '') ||
      !ok(1)
    ) {
      S.err = 'Weak Password or unmatched password';
    } else {
      if (S.busy) return;

      const sc = S.sc;

      S.busy = 1;
      S.err = '';
      redraw();

      const r = await Api.signUp(un, em, F.pw1);

      S.busy = 0;

      if (S.sc !== sc) return;

      if (!r.ok) {
        S.err = r.error;
        return redraw();
      }

      startSession(r.account);

      S.err = '';

      return go('skills');
    }

    redraw();
  },

  // ==========================================
  // PASSWORD RECOVERY
  // ==========================================

  // Do not simulate password recovery.
  sendcode() {
    S.err =
      'Password recovery is not available yet. Contact the project team.';

    S.sent = 0;
    redraw();
  },

  verify() {
    S.err =
      'Password recovery is not available yet.';

    redraw();
  },

  reset() {
    const result = Api.resetPassword(
      F.fe,
      F.pw1
    );

    F.pw1 = '';
    F.pw2 = '';
    S.done = 0;

    S.err =
      result.error ||
      'Password recovery is not available yet.';

    redraw();
  },

  // ==========================================
  // SIGN OUT
  // ==========================================

  ask() {
    ovl('ask');
  },

  async out() {
    if (S.busy) return;

    S.busy = 1;

    if (!USE_MOCK) {
      const result = await Api.signOut();

      if (!result.ok) {
        S.busy = 0;

        S.err =
          result.error ||
          'Could not sign out. Please try again.';

        toast(S.err);
        redraw();
        return;
      }
    }

    Store.clearUser();
    go('signin', {}, 0);
  },
});
