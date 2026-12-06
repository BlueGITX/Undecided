
const MockApi = (() => {
  const KEY = 'accounts';

  const norm = (em) =>
    String(em || '').trim().toLowerCase();

  const all = () =>
    Storage.local.get(KEY, {}) || {};

  const write = (db) =>
    Storage.local.set(KEY, db);

  const byEmail = (em) =>
    Object.values(all()).find(
      (a) => a.em === norm(em)
    ) || null;

  const uid = () =>
    'u' +
    Date.now().toString(36) +
    Math.random().toString(36).slice(2, 7);

  const emptyProfile = () => ({
    name: 'Name',
    user: '',
    em: '',
    av: null,
    bio: '',
    loc: '',
    gender: '',
    age: '',
    hobby: '',
    skills: [],
    ints: [],
    role: ''
  });

  function create(em, pw, profile) {
    const db = all();
    const id = uid();

    db[id] = {
      id,
      em: norm(em),
      pw,
      profile: {
        ...emptyProfile(),
        ...profile,
        em: norm(em)
      },
      data: seedUserData()
    };

    write(db);
    return db[id];
  }

  return {
    emptyProfile,

    isValidEmail: (em) =>
      /^\S+@\S+\.\S+$/.test(
        String(em || '').trim()
      ),

    getAccount(id) {
      return (id && all()[id]) || null;
    },

    signIn(em, pw) {
      const acc = byEmail(em);

      if (acc) {
        return acc.pw === pw
          ? { ok: true, account: acc }
          : {
              ok: false,
              error: 'Wrong email or password'
            };
      }

      return {
        ok: true,
        account: create(em, pw, {})
      };
    },

    signUp(user, em, pw) {
      if (byEmail(em)) {
        return {
          ok: false,
          error: 'You have an account already!'
        };
      }

      return {
        ok: true,
        account: create(em, pw, { user })
      };
    },

    accountExists: (em) =>
      !!byEmail(em),

    resetPassword(em, pw) {
      const db = all();

      const acc = Object.values(db).find(
        (a) => a.em === norm(em)
      );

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

      if (!acc) {
        return {
          ok: false,
          error: 'Account not found'
        };
      }

      if (acc.pw !== current) {
        return {
          ok: false,
          error: 'Current password is wrong'
        };
      }

      acc.pw = next;
      write(db);

      return { ok: true };
    },

    save(id, profile, data) {
      const db = all();
      const acc = db[id];

      if (!acc) {
        return {
          ok: false,
          error: 'Account not found'
        };
      }

      if (profile) {
        const em = norm(profile.em);

        if (em && em !== acc.em) {
          if (
            Object.values(db).some(
              (a) =>
                a.id !== id &&
                a.em === em
            )
          ) {
            return {
              ok: false,
              error:
                'This email is already used by another account'
            };
          }

          acc.em = em;
        }

        acc.profile = {
          ...acc.profile,
          ...profile,
          em: acc.em
        };
      }

      if (data) {
        acc.data = data;
      }

      write(db);

      return {
        ok: true,
        account: acc
      };
    },

    emailTaken(em, exceptId) {
      const a = byEmail(em);
      return !!a && a.id !== exceptId;
    }
  };
})();


// ==============================================
// MINDLEND BACKEND CONFIGURATION
// ==============================================

const USE_MOCK = false;

const PUBLIC_BACKEND =
  'https://<public-backend>/api';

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
          name:
            data.headerName ||
            'X-CSRF-TOKEN',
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

async function call(
  method,
  path,
  body,
  retried = false
) {
  try {
    const upperMethod =
      String(method).toUpperCase();

    const headers = {};

    if (body !== undefined) {
      headers['Content-Type'] =
        'application/json';
    }

    if (
      !['GET', 'HEAD', 'OPTIONS'].includes(
        upperMethod
      )
    ) {
      Object.assign(
        headers,
        await csrfHeader()
      );
    }

    const res = await fetch(
      BASE_URL + path,
      {
        method: upperMethod,
        headers,
        credentials: 'include',
        body:
          body === undefined
            ? undefined
            : JSON.stringify(body)
      }
    );

    const data = await res.json().catch(
      () => ({})
    );

    // Preserve the main branch's CSRF
    // refresh and retry behavior.
    const possiblyStaleCsrf =
      res.status === 403 ||
      (
        res.status === 401 &&
        !data.error
      );

    if (
      possiblyStaleCsrf &&
      !['GET', 'HEAD', 'OPTIONS'].includes(
        upperMethod
      ) &&
      !retried
    ) {
      csrf = null;

      return call(
        upperMethod,
        path,
        body,
        true
      );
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


// ==============================================
// BACKEND ERROR HANDLING
// ==============================================

const SERVER_DOWN =
  'Cannot reach the server. Is the backend running?';

function rememberServerId(result, userId) {
  if (
    result.ok &&
    userId != null
  ) {
    MockApi.save(
      result.account.id,
      { bid: userId },
      null
    );
  }

  return result;
}


// ==============================================
// REAL BACKEND API
// ==============================================

const RealApi = {
  ...MockApi,

  accountExists: () => false,

  // ------------------------------------------
  // LOGIN
  // ------------------------------------------

  async signIn(em, pw) {
    const r = await call(
      'POST',
      '/auth/login',
      {
        email: em,
        password: pw
      }
    );

    if (r.status === 0) {
      return {
        ok: false,
        error: SERVER_DOWN
      };
    }

    if (!r.ok) {
      return {
        ok: false,
        error:
          r.data.error ||
          'Wrong email or password'
      };
    }

    // Refresh CSRF after the login session
    // is established.
    csrf = null;

    // Preserve local prototype behavior.
    MockApi.resetPassword(em, pw);

    return rememberServerId(
      MockApi.signIn(em, pw),
      r.data.user_id
    );
  },

  // ------------------------------------------
  // REGISTRATION + AUTOMATIC LOGIN
  // ------------------------------------------

  async signUp(user, em, pw) {

    // Step 1: Register in Spring Boot / Neon.
    const r = await call(
      'POST',
      '/auth/register',
      {
        fullName: user,
        email: em,
        password: pw
      }
    );

    if (r.status === 0) {
      return {
        ok: false,
        error: SERVER_DOWN
      };
    }

    if (r.status === 409) {
      return {
        ok: false,
        error: 'You have an account already!'
      };
    }

    if (!r.ok) {
      return {
        ok: false,
        error:
          r.data.error ||
          'Please check your details and try again'
      };
    }

    // Step 2: Get a fresh CSRF token before
    // creating the authenticated session.
    csrf = null;

    // Step 3: Automatically log in.
    const loginResult = await call(
      'POST',
      '/auth/login',
      {
        email: em,
        password: pw
      }
    );

    if (!loginResult.ok) {
      return {
        ok: false,
        error:
          'Account created, but automatic login failed. Please sign in.'
      };
    }

    // Login may rotate the session.
    csrf = null;

    // Step 4: Preserve the prototype profile.
    let local = MockApi.signUp(
      user,
      em,
      pw
    );

    if (!local.ok) {
      MockApi.resetPassword(em, pw);
      local = MockApi.signIn(em, pw);
    }

    // Step 5: Associate the local account
    // with its real Neon user ID.
    return rememberServerId(
      local,
      r.data.user_id
    );
  }
};


// ==============================================
// ACTIVE API SELECTION
// ==============================================

const Api = USE_MOCK
  ? MockApi
  : RealApi;
