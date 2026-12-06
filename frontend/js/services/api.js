
const MockApi = (() => {
  const KEY = 'accounts';
  const norm = (email) => String(email || '').trim().toLowerCase();
  const uid = () => 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  const emptyProfile = () => ({
    name: 'Name', user: '', em: '', av: null, bio: '', loc: '',
    gender: '', age: '', hobby: '', skills: [], ints: [], role: ''
  });

  // Remove passwords saved by older MindLend versions.
  // Keep the existing profile and prototype data.
  function readAccounts() {
    const saved = Storage.local.get(KEY, {});
    const db = saved && typeof saved === 'object' && !Array.isArray(saved)
      ? saved : {};
    let changed = false;

    for (const [id, account] of Object.entries(db)) {
      if (!account || typeof account !== 'object') continue;
      for (const field of ['pw', 'password', 'passwordHash']) {
        if (Object.prototype.hasOwnProperty.call(account, field)) {
          delete account[field];
          changed = true;
        }
      }
    }

    if (changed && !Storage.local.set(KEY, db)) {
      Storage.local.remove(KEY);
      console.warn('MindLend: removed legacy accounts after storage cleanup failed.');
      return {};
    }
    return db;
  }

  function writeAccounts(db) {
    // Never persist credential fields.
    for (const account of Object.values(db)) {
      if (account && typeof account === 'object') {
        delete account.pw;
        delete account.password;
        delete account.passwordHash;
      }
    }
    return Storage.local.set(KEY, db);
  }

  const byEmail = (email) =>
    Object.values(readAccounts()).find((a) => a && a.em === norm(email)) || null;

  function ensureLocalAccount(email, profile = {}, serverId = null) {
    const db = readAccounts();
    const normalizedEmail = norm(email);
    let account = Object.values(db).find((a) => a && a.em === normalizedEmail);

    if (!account) {
      const id = uid();
      account = {
        id,
        em: normalizedEmail,
        profile: { ...emptyProfile(), ...profile, em: normalizedEmail },
        data: seedUserData()
      };
      db[id] = account;
    } else {
      account.profile = {
        ...emptyProfile(),
        ...(account.profile || {}),
        ...profile,
        em: normalizedEmail
      };
    }

    if (serverId != null) account.profile.bid = serverId;
    writeAccounts(db);
    return { ok: true, account };
  }

  // Clean up legacy accounts when api.js loads.
  readAccounts();

  return {
    emptyProfile,
    ensureLocalAccount,

    isValidEmail: (email) =>
      /^\S+@\S+\.\S+$/.test(String(email || '').trim()),

    getAccount(id) {
      return id ? readAccounts()[id] || null : null;
    },

    // Password validation belongs to Spring Boot.
    signIn() {
      return {
        ok: false,
        error: 'Sign in requires the Spring Boot backend.'
      };
    },

    signUp(user, email) {
      if (byEmail(email)) {
        return {
          ok: false,
          error: 'You have an account already!'
        };
      }
      return ensureLocalAccount(email, { user });
    },

    accountExists(email) {
      return !!byEmail(email);
    },

    resetPassword() {
      return {
        ok: false,
        error: 'Password recovery is not available yet.'
      };
    },

    verifyPassword() {
      return false;
    },

    changePassword() {
      return {
        ok: false,
        error: 'Password changes are not available yet.'
      };
    },

    save(id, profile, data) {
      const db = readAccounts();
      const account = db[id];

      if (!account) {
        return {
          ok: false,
          error: 'Account not found'
        };
      }

      if (profile) {
        const nextEmail = norm(profile.em || account.em);

        if (
          nextEmail !== account.em &&
          Object.values(db).some(
            (a) => a && a.id !== id && a.em === nextEmail
          )
        ) {
          return {
            ok: false,
            error: 'This email is already used by another account'
          };
        }

        account.em = nextEmail;
        account.profile = {
          ...account.profile,
          ...profile,
          em: nextEmail
        };
      }

      if (data) account.data = data;

      writeAccounts(db);

      return {
        ok: true,
        account
      };
    },

    emailTaken(email, exceptId) {
      const account = byEmail(email);
      return !!account && account.id !== exceptId;
    }
  };
})();


// ==============================================
// SPRING BOOT API CONNECTION
// ==============================================

const USE_MOCK = false;

const PUBLIC_BACKEND = 'https://<public-backend>/api';

const IS_LOCAL = [
  'localhost',
  '127.0.0.1',
  ''
].includes(location.hostname);

const BASE_URL = IS_LOCAL
  ? 'http://localhost:8080/api'
  : PUBLIC_BACKEND;


// ==============================================
// CSRF TOKEN MANAGEMENT
// ==============================================

let csrf = null;

async function csrfHeader() {
  if (!csrf) {
    try {
      const res = await fetch(
        BASE_URL + '/auth/csrf',
        {
          credentials: 'include'
        }
      );

      const data = res.ok
        ? await res.json()
        : null;

      if (data && data.token) {
        csrf = {
          name: data.headerName || 'X-CSRF-TOKEN',
          token: data.token
        };
      }
    } catch (error) {
      console.error(
        'Could not load CSRF token:',
        error
      );
    }
  }

  return csrf
    ? { [csrf.name]: csrf.token }
    : {};
}


// ==============================================
// SHARED API REQUEST FUNCTION
// ==============================================

async function call(method, path, body, retried = false) {
  try {
    const upperMethod = String(method).toUpperCase();
    const headers = {};

    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    if (!['GET', 'HEAD', 'OPTIONS'].includes(upperMethod)) {
      Object.assign(headers, await csrfHeader());
    }

    const res = await fetch(BASE_URL + path, {
      method: upperMethod,
      headers,
      credentials: 'include',
      body: body === undefined
        ? undefined
        : JSON.stringify(body)
    });

    const data = await res.json().catch(() => ({}));

    // Refresh a possibly stale CSRF token once.
    if (
      (
        res.status === 403 ||
        (res.status === 401 && !data.error)
      ) &&
      !['GET', 'HEAD', 'OPTIONS'].includes(upperMethod) &&
      !retried
    ) {
      csrf = null;
      return call(upperMethod, path, body, true);
    }

    return {
      ok: res.ok,
      status: res.status,
      data
    };

  } catch (error) {
    console.error(
      'Backend connection failed:',
      error
    );

    return {
      ok: false,
      status: 0,
      data: {}
    };
  }
}

const SERVER_DOWN =
  'Cannot reach the server. Is the backend running?';


// ==============================================
// AUTHENTICATED BACKEND API
// ==============================================

const RealApi = {
  ...MockApi,

  // Let Neon enforce unique email addresses.
  accountExists: () => false,

  // ------------------------------------------
  // LOGIN
  // ------------------------------------------

  async signIn(email, password) {
    const res = await call(
      'POST',
      '/auth/login',
      {
        email,
        password
      }
    );

    if (res.status === 0) {
      return {
        ok: false,
        error: SERVER_DOWN
      };
    }

    if (!res.ok) {
      return {
        ok: false,
        error:
          res.data.error ||
          'Wrong email or password'
      };
    }

    // Spring Boot rotates the session at login.
    csrf = null;

    // Keep prototype profile data without passwords.
    return MockApi.ensureLocalAccount(
      email,
      {},
      res.data.user_id ?? null
    );
  },

  // ------------------------------------------
  // REGISTRATION + AUTOMATIC LOGIN
  // ------------------------------------------

  async signUp(user, email, password) {

    // Step 1: Register the user in Neon.
    const reg = await call(
      'POST',
      '/auth/register',
      {
        fullName: user,
        email,
        password
      }
    );

    if (reg.status === 0) {
      return {
        ok: false,
        error: SERVER_DOWN
      };
    }

    if (reg.status === 409) {
      return {
        ok: false,
        error: 'You have an account already!'
      };
    }

    if (!reg.ok) {
      return {
        ok: false,
        error:
          reg.data.error ||
          'Please check your details and try again'
      };
    }

    // Step 2: Refresh CSRF before login.
    csrf = null;

    // Step 3: Automatically create a login session.
    const login = await call(
      'POST',
      '/auth/login',
      {
        email,
        password
      }
    );

    if (!login.ok) {
      return {
        ok: false,
        error:
          'Account created, but automatic login failed. Please sign in.'
      };
    }

    csrf = null;

    // Step 4: Save local prototype profile,
    // associating it with the real database ID.
    return MockApi.ensureLocalAccount(
      email,
      { user },
      reg.data.user_id ?? login.data.user_id ?? null
    );
  },

  // ------------------------------------------
  // LOGOUT
  // ------------------------------------------

  async signOut() {
    const res = await call(
      'POST',
      '/auth/logout'
    );

    if (res.ok) {
      csrf = null;
    }

    return {
      ok: res.ok,
      error: res.ok
        ? null
        : (
          res.data.error ||
          'Could not sign out. Please try again.'
        )
    };
  },

  // ------------------------------------------
  // PASSWORD MANAGEMENT
  // ------------------------------------------

  // These require real backend endpoints.
  resetPassword: () => ({
    ok: false,
    error:
      'Password recovery is not available until the backend implements it.'
  }),

  verifyPassword: () => false,

  changePassword: () => ({
    ok: false,
    error:
      'Password changes are not available until the backend implements them.'
  })
};


// ==============================================
// ACTIVE API SELECTION
// ==============================================

const Api = USE_MOCK
  ? MockApi
  : RealApi;
