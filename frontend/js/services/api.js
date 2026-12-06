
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
              (a) => a.id !== id && a.em === em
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
// MINDLEND BACKEND API CONFIGURATION
// ==============================================

const USE_MOCK = false;

// Local development backend.
// Replace the deployment placeholder when deployed.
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
// CSRF AND SESSION COOKIE SUPPORT
// ==============================================

async function call(method, path, body) {
  try {
    const headers = {};

    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    // Obtain a CSRF token before changing data.
    if (
      !['GET', 'HEAD', 'OPTIONS'].includes(
        method.toUpperCase()
      )
    ) {
      const csrfResponse = await fetch(
        BASE_URL + '/auth/csrf',
        {
          credentials: 'include'
        }
      );

      if (!csrfResponse.ok) {
        return {
          ok: false,
          status: csrfResponse.status,
          data: {
            error: 'Could not obtain CSRF token'
          }
        };
      }

      const csrf = await csrfResponse.json();

      headers[
        csrf.headerName || 'X-CSRF-TOKEN'
      ] = csrf.token;
    }

    // Send the API request.
    const res = await fetch(
      BASE_URL + path,
      {
        method,
        credentials: 'include',
        headers,
        body:
          body === undefined
            ? undefined
            : JSON.stringify(body)
      }
    );

    const data = await res.json().catch(
      () => ({})
    );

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
// REAL BACKEND AUTHENTICATION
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

    // Keep local prototype state synchronized.
    MockApi.resetPassword(em, pw);

    return rememberServerId(
      MockApi.signIn(em, pw),
      r.data.user_id
    );
  },

  // ------------------------------------------
  // REGISTER AND AUTOMATICALLY LOG IN
  // ------------------------------------------

  async signUp(user, em, pw) {
    // Step 1: Register the account in Neon.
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

    // Step 2: Log into Spring Boot after registration.
    // This establishes an authenticated session.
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

    // Step 3: Preserve the existing local prototype state.
    let local = MockApi.signUp(
      user,
      em,
      pw
    );

    if (!local.ok) {
      MockApi.resetPassword(em, pw);
      local = MockApi.signIn(em, pw);
    }

    // Step 4: Associate local profile with database ID.
    return rememberServerId(
      local,
      r.data.user_id
    );
  }
};


// ==============================================
// ACTIVE API
// ==============================================

const Api = USE_MOCK ? MockApi : RealApi;
