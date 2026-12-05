
const MockApi = (() => {
  const KEY = 'accounts';
  const norm = (em) =>
    String(em || '')
      .trim()
      .toLowerCase();
  const all = () => Storage.local.get(KEY, {}) || {};
  const write = (db) => Storage.local.set(KEY, db);
  const byEmail = (em) => Object.values(all()).find((a) => a.em === norm(em)) || null;
  const uid = () => 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  const emptyProfile = () => ({ name: 'Name', user: '', em: '', av: null, bio: '', loc: '', gender: '', age: '', hobby: '', skills: [], ints: [], role: '' });

  function create(em, pw, profile) {
    const db = all();
    const id = uid();
    db[id] = { id, em: norm(em), pw, profile: { ...emptyProfile(), ...profile, em: norm(em) }, data: seedUserData() };
    write(db);
    return db[id];
  }

  return {
    emptyProfile,
    isValidEmail: (em) => /^\S+@\S+\.\S+$/.test(String(em || '').trim()),

    getAccount(id) {
      return (id && all()[id]) || null;
    },


    signIn(em, pw) {
      const acc = byEmail(em);
      if (acc) return acc.pw === pw ? { ok: true, account: acc } : { ok: false, error: 'Wrong email or password' };
      return { ok: true, account: create(em, pw, {}) };
    },

    signUp(user, em, pw) {
      if (byEmail(em)) return { ok: false, error: 'You have an account already!' };
      return { ok: true, account: create(em, pw, { user }) };
    },

    accountExists: (em) => !!byEmail(em),

    resetPassword(em, pw) {
      const db = all();
      const acc = Object.values(db).find((a) => a.em === norm(em));
      if (acc) {
        acc.pw = pw;
        write(db);
      }
      return { ok: true };
    },

    verifyPassword(id, pw) {
      const acc = all()[id];
      return !!acc && acc.pw === pw;
    },

    changePassword(id, current, next) {
      const db = all();
      const acc = db[id];
      if (!acc) return { ok: false, error: 'Account not found' };
      if (acc.pw !== current) return { ok: false, error: 'Current password is wrong' };
      acc.pw = next;
      write(db);
      return { ok: true };
    },

    save(id, profile, data) {
      const db = all();
      const acc = db[id];
      if (!acc) return { ok: false, error: 'Account not found' };
      if (profile) {
        const em = norm(profile.em);
        if (em && em !== acc.em) {
          if (Object.values(db).some((a) => a.id !== id && a.em === em)) return { ok: false, error: 'This email is already used by another account' };
          acc.em = em;
        }
        acc.profile = { ...acc.profile, ...profile, em: acc.em };
      }
      if (data) acc.data = data;
      write(db);
      return { ok: true, account: acc };
    },

    emailTaken(em, exceptId) {
      const a = byEmail(em);
      return !!a && a.id !== exceptId;
    },
  };
})();



const USE_MOCK = false;
const BASE_URL = 'http://localhost:8080/api';

/* One helper for every request. Never throws: status 0 means the server could not be reached. */
async function call(method, path, body) {
  try {
    const res = await fetch(BASE_URL + path, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  } catch (err) {
    return { ok: false, status: 0, data: {} };
  }
}

const SERVER_DOWN = 'Cannot reach the server. Is the backend running?';

function rememberServerId(result, userId) {
  if (result.ok && userId != null) MockApi.save(result.account.id, { bid: userId }, null);
  return result;
}

const RealApi = {
  ...MockApi,
  accountExists: () => false,

  async signIn(em, pw) {
    const r = await call('POST', '/auth/login', { email: em, password: pw });
    if (r.status === 0) return { ok: false, error: SERVER_DOWN };
    if (!r.ok) return { ok: false, error: 'Wrong email or password' };
    MockApi.resetPassword(em, pw); // keep the local copy in step with the server
    return rememberServerId(MockApi.signIn(em, pw), r.data.user_id);
  },

  async signUp(user, em, pw) {
    const r = await call('POST', '/auth/register', { fullName: user, email: em, password: pw });
    if (r.status === 0) return { ok: false, error: SERVER_DOWN };
    if (r.status === 409) return { ok: false, error: 'You have an account already!' };
    if (!r.ok) return { ok: false, error: r.data.error || 'Please check your details and try again' };
    let local = MockApi.signUp(user, em, pw);
    if (!local.ok) {
      MockApi.resetPassword(em, pw);
      local = MockApi.signIn(em, pw);
    }
    return rememberServerId(local, r.data.user_id);
  },
};

const Api = USE_MOCK ? MockApi : RealApi;
