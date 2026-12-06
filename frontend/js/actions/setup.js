
const addUnique = (list, value, max) => {
  const c = String(value || '')
    .trim()
    .slice(0, max);

  if (
    c &&
    !list.some(
      (x) => x.toLowerCase() == c.toLowerCase()
    )
  ) {
    list.push(c);
  }

  return c;
};

const toggleIn = (list, value) => {
  const i = list.indexOf(value);

  i < 0
    ? list.push(value)
    : list.splice(i, 1);
};


// ==============================================
// MINDLEND SKILLS BACKEND INTEGRATION
// ==============================================

// Normalize frontend and database skill names.
const normalizeSkillName = (value) =>
  String(value || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');


// Match a selected skill to the Neon catalog.
//
// First try an exact match.
// Otherwise allow a unique descriptive match:
// "Python" -> "Python Programming"
//
// Ambiguous or unknown skills are not assigned.
function findBackendSkill(name, catalog) {
  const wanted = normalizeSkillName(name);

  if (!wanted) return null;

  const exact = catalog.filter(
    (skill) =>
      normalizeSkillName(skill.skill_name) === wanted
  );

  if (exact.length === 1) {
    return exact[0];
  }

  if (exact.length > 1) {
    return null;
  }

  const prefixMatches = catalog.filter(
    (skill) =>
      normalizeSkillName(skill.skill_name)
        .startsWith(wanted + ' ')
  );

  return prefixMatches.length === 1
    ? prefixMatches[0]
    : null;
}


// Save selected teaching skills for the
// currently authenticated Spring Boot user.
async function saveTeachingSkills(selectedSkills) {
  if (!selectedSkills.length) {
    return;
  }

  // Retrieve actual skill IDs from Neon.
  const catalogResult = await call(
    'GET',
    '/skills'
  );

  if (
    !catalogResult.ok ||
    !Array.isArray(catalogResult.data)
  ) {
    throw new Error(
      'Could not load skills from the backend. Please try again.'
    );
  }

  const catalog = catalogResult.data;
  const matched = new Map();
  const unknown = [];

  // Resolve every skill before saving.
  for (const name of selectedSkills) {
    const backendSkill = findBackendSkill(
      name,
      catalog
    );

    if (!backendSkill) {
      unknown.push(name);
      continue;
    }

    matched.set(
      backendSkill.skill_id,
      backendSkill
    );
  }

  if (unknown.length) {
    throw new Error(
      'These skills are not in the database: ' +
      unknown.join(', ') +
      '. Go back and select supported skills.'
    );
  }

  // Assign skills to the authenticated user.
  for (const skill of matched.values()) {
    const result = await call(
      'POST',
      '/users/me/skills',
      {
        skillId: skill.skill_id,
        skillType: 'teach'
      }
    );

    // 201 means created.
    // 409 means the skill was already assigned.
    if (result.status === 201 ||
        result.status === 409) {
      continue;
    }

    if (result.status === 401) {
      throw new Error(
        'Your login session has expired. Please sign in again.'
      );
    }

    throw new Error(
      result.data?.error ||
      'Could not save ' +
      skill.skill_name +
      '. Please try again.'
    );
  }
}


// ==============================================
// ONBOARDING ACTIONS
// ==============================================

Object.assign(A, {

  // ------------------------------------------
  // TEACHING SKILLS
  // ------------------------------------------

  skillPick(d) {
    toggleIn(S.me.skills, d.s);
    S.err = '';
    redraw();
  },

  skillAdd(d) {
    if (
      !addUnique(
        S.me.skills,
        d.s,
        40
      )
    ) {
      return;
    }

    F.sq = '';
    S.err = '';
    redraw();
  },


  // ------------------------------------------
  // INTERESTS
  // ------------------------------------------

  int(d) {
    toggleIn(S.me.ints, d.c);
    F.iq = '';
    S.err = '';
    redraw();
  },

  intAdd(d) {
    if (
      !addUnique(
        S.me.ints,
        d.c,
        40
      )
    ) {
      return;
    }

    F.iq = '';
    S.err = '';
    redraw();
  },


  // ------------------------------------------
  // PROFILE PICTURE
  // ------------------------------------------

  pick(d) {
    S.pick = +d.i;
    redraw();
  },

  photoPrev() {
    S.pick = (
      (S.pick == null ? 0 : S.pick) - 1 + 20
    ) % 20;

    redraw();
  },

  photoNext() {
    S.pick = (
      (S.pick == null ? 0 : S.pick) + 1
    ) % 20;

    redraw();
  },

  photook() {
    S.me.av =
      S.pick == null ? 0 : S.pick;

    if (String(F.fn || '').trim()) {
      S.me.name = String(F.fn).trim();
    }

    go('about');
  },


  // ------------------------------------------
  // PERSONAL INFORMATION
  // ------------------------------------------

  gen(d) {
    F.g = d.g;
    S.me.gender = d.g;
    S.err = '';
    redraw();
  },

  role(d) {
    S.me.role = d.r;
    S.err = '';
    redraw();
  },


  // ------------------------------------------
  // COMPLETE ONBOARDING
  // ------------------------------------------

  async finish() {
    if (!S.me.role) {
      S.err =
        'Choose how you want to use MindLend';

      return redraw();
    }

    if (S.busy) {
      return;
    }

    S.busy = 1;
    S.err = '';

    try {
      // Save teaching skills to Neon.
      // Authentication was established
      // automatically during registration.
      if (
        !USE_MOCK &&
        S.me.skills.length > 0
      ) {
        await saveTeachingSkills(
          S.me.skills
        );
      }

      // Preserve the existing profile setup.
      const M = S.me;

      if (
        M.name === 'Name' &&
        M.user
      ) {
        M.name = M.user;
      }

      M.loc =
        String(F.loc || '').trim() ||
        M.loc;

      M.gender =
        F.g ||
        M.gender ||
        '';

      if (F.dob) {
        M.age =
          ageFrom(F.dob) ||
          M.age;
      }

      if (String(F.fn || '').trim()) {
        M.name = String(F.fn).trim();
      }

      S.busy = 0;
      S.err = '';
      S.st = [];
      S.tab = 'obj';

      go('home', {}, 0);

    } catch (error) {
      S.busy = 0;

      console.error(
        'MindLend onboarding error:',
        error
      );

      S.err =
        error.message ||
        'Could not complete setup. Please try again.';

      redraw();
    }
  }

});
