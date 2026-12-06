
const EDIT_FIELDS = [
  'en',
  'eu',
  'ee',
  'el',
  'eb',
  'eage',
  'egender',
  'ehobby',
  'eiq',
  'esq'
];

function resetEditDraft() {
  EDIT_FIELDS.forEach((k) => delete F[k]);

  S.eint = null;
  S.esk = null;
  S.eav = null;
}

ON_ENTER.edit = resetEditDraft;

Object.assign(A, {

  sw(d) {
    S[d.k] = S[d.k] ? 0 : 1;
    Store.applyTheme();
    redraw();
  },

  pv(d) {
    S.pv[d.k] = S.pv[d.k] ? 0 : 1;
    redraw();
  },

  epick(d) {
    S.eav = +d.i;
    redraw();
  },

  eback() {
    resetEditDraft();
    back();
  },

  erem(d) {
    S.eint = S.eint.filter((c) => c != d.c);
    redraw();
  },

  eadd(d) {
    if (!addUnique(S.eint, d.c, 30)) return;

    F.eiq = '';
    redraw();
  },

  skrem(d) {
    S.esk = S.esk.filter((c) => c != d.c);
    redraw();
  },

  skadd(d) {
    if (!addUnique(S.esk, d.c, 30)) return;

    F.esq = '';
    redraw();
  },

  // ==========================================
  // SAVE PROFILE
  // ==========================================

  save() {
    const M = S.me,
      val = (k, cur) =>
        String(F[k] ?? cur ?? '').trim(),
      em = val('ee', M.em).toLowerCase(),
      user = val('eu', M.user),
      age = val('eage', M.age);

    if (!user) {
      return toast('Username can’t be empty');
    }

    if (!Api.isValidEmail(em)) {
      return toast('Enter a valid email address');
    }

    if (Api.emailTaken(em, S.uid)) {
      return toast(
        'This email is already used by another account'
      );
    }

    if (age && !(+age >= 13 && +age <= 120)) {
      return toast(
        'Age must be between 13 and 120'
      );
    }

    Object.assign(M, {
      name: val('en', '') || M.name,
      user,
      em,
      age,
      loc: val('el', M.loc),
      bio: val('eb', M.bio),
      gender: F.egender ?? M.gender,
      hobby: val('ehobby', M.hobby),
    });

    if (S.eint) {
      M.ints = S.eint;
    }

    if (S.esk) {
      M.skills = S.esk;
    }

    if (S.eav != null) {
      M.av = S.eav;
    }

    resetEditDraft();

    toast('Changes saved');
    back();
  },

  // ==========================================
  // CHANGE PASSWORD
  // ==========================================

  chpw() {
    const current = F.cp0 || '',
      next = F.cp1 || '',
      confirm = F.cp2 || '';

    if (!current) {
      S.err = 'Enter your current password';
    } else if (next.length < 8) {
      S.err =
        'New password must be at least 8 characters';
    } else if (next === current) {
      S.err =
        'New password must differ from the current one';
    } else if (next !== confirm) {
      S.err = 'Passwords don’t match';
    } else {
      // Only the backend can change a password.
      const result = Api.changePassword(
        S.uid,
        current,
        next
      );

      F.cp0 = '';
      F.cp1 = '';
      F.cp2 = '';

      if (!result.ok) {
        S.err =
          result.error ||
          'Unable to change password.';

        return redraw();
      }

      S.err = '';

      toast('Password changed');
      return back();
    }

    redraw();
  },

  // ==========================================
  // HELP AND SUPPORT
  // ==========================================

  faq(d) {
    go('faq', { i: +d.i }, S.sc != 'faq');
  },

  supportSend() {
    const type = String(
        F.supType || ''
      ).trim(),
      sub = String(
        F.supSubject || ''
      ).trim(),
      msg = String(
        F.supMessage || ''
      ).trim();

    if (!type || !sub || !msg) {
      S.err =
        'Please choose an issue type and fill in the subject and message';

      return redraw();
    }

    S.err = '';

    F.supType = '';
    F.supSubject = '';
    F.supMessage = '';

    toast('Support request sent');
    back();
  },
});
