const IMG = {
  logo: '../assets/img/logo.webp',
  n: ['../assets/img/nav/home.webp', '../assets/img/nav/search.webp', '../assets/img/nav/messages.webp', '../assets/img/nav/reviews.webp', '../assets/img/nav/profile.webp'],
};

const SPL = {
  base: '../assets/img/splash/base.webp',
  pL: '../assets/img/splash/pL.webp',
  pR: '../assets/img/splash/pR.webp',
  ar: '../assets/img/splash/ar.webp',
  br: '../assets/img/splash/br.webp',
  mind: '../assets/img/splash/mind.webp',
  lend: '../assets/img/splash/lend.webp',
  tag: '../assets/img/splash/tag.webp',
};

const P = [
  {
    id: 1,
    n: 'Alex Chen',
    sk: 'Math / Physics',
    hb: 'Chess',
    g: 'Male',
    a: 24,
    l: 'Berlin, Germany',
    r: 4.8,
    on: 1,
    av: 11,
    bio: 'PhD student. I explain physics with cooking examples.',
  },
  {
    id: 2,
    n: 'Sofia Marín',
    sk: 'Spanish / Guitar',
    hb: 'Hiking',
    g: 'Female',
    a: 29,
    l: 'Madrid, Spain',
    r: 4.9,
    on: 0,
    av: 5,
    bio: 'Native speaker, patient teacher, loves live music.',
  },
  {
    id: 3,
    n: 'Bat-Erdene',
    sk: 'Python / Mongolian',
    hb: 'Archery',
    g: 'Male',
    a: 27,
    l: 'Ulaanbaatar, Mongolia',
    r: 4.7,
    on: 1,
    av: 13,
    bio: 'Software engineer. Happy to swap code for language practice.',
  },
  {
    id: 4,
    n: 'Mia Johnson',
    sk: 'Yoga / Fitness',
    hb: 'Baking',
    g: 'Female',
    a: 31,
    l: 'Austin, USA',
    r: 4.6,
    on: 1,
    av: 18,
    bio: 'Certified yoga coach with 6 years of experience.',
  },
  {
    id: 5,
    n: 'Lukas Weber',
    sk: 'German / Cooking',
    hb: 'Cycling',
    g: 'Male',
    a: 35,
    l: 'Munich, Germany',
    r: 4.5,
    on: 0,
    av: 3,
    bio: 'Chef who teaches German over a hot pan.',
  },
];

/* Catalogues */
const SK = ['Fitness coach', 'German language', 'Yoga', 'Guitar basics', 'Python for beginners'];
const INT = ['Cooking', 'Speaking skill', 'Physics', 'Programming', 'Music', 'Languages', 'Fitness', 'Design'];
const INT2 = [...new Set([...INT, 'Math', 'Yoga', 'Guitar', 'Photography', 'Chess', 'Writing', 'Public speaking', 'Data science', 'Spanish', 'German'])];
const SKILL2 = [
  'Programming',
  'Python',
  'Java',
  'Web development',
  'Data science',
  'Mathematics',
  'Physics',
  'English',
  'German',
  'Guitar',
  'Fitness',
  'Graphic design',
  'Public speaking',
  'Photography',
  'Cooking',
];

const REV = [
  'Patient and thorough, explained every step clearly. I learned more in one hour than in weeks alone.',
  'Very well prepared and friendly. We swapped skills and both left with something new.',
  'Great energy! Gave me practice tasks after the session, which really helped.',
  'Clear, kind and on time. I’d happily book another session.',
  'Knows the subject deeply and makes it easy to follow. Highly recommended.',
  'A little shy at the start, but a wonderful teacher once we got going.',
];


const FAQ = [
  [
    '🔎',
    'How do I find a match?',
    'Open Search, type a skill or a name, then use the Top rated or Online now filters. Open a profile, read the reviews, and tap To request. Once the person accepts, you are matched and can chat.',
  ],
  [
    '🗓️',
    'How do I set a session?',
    'Go to Home → Session and tap +. Pick your match, the subject, the study time (hh:mm–hh:mm) and the dates, then tap Add. The session shows up under Started sessions.',
  ],
  [
    '✖️',
    'How do I cancel my session?',
    'Go to Home → Session and tap Cancel session on the card, then confirm. Message your partner first so they know. To end a session you have already done, use Finish the session instead and leave a review.',
  ],
  ['⏱️', 'How long can I study?', 'You choose the time slot when you add a session. We suggest 30–90 minutes so you both have time to teach and to learn.'],
  [
    '🚫',
    'What if I’m suspended?',
    'A suspended account can’t log in or find matches until an admin lifts the suspension. You’ll see the reason on the sign-in screen and can contact support to appeal. A blocked account is permanent.',
  ],
];

function seedUserData() {
  const msgs = {};
  P.forEach((p) => (msgs[p.id] = { m: [{ t: 'Hi! Ready to swap skills?' }], a: 0, pin: 0, mute: 0, un: p.id == 1 ? 2 : 0 }));
  const pub = {};
  P.forEach((p) => {
    const o = P.filter((x) => x.id != p.id);
    pub[p.id] = [0, 1, 2].map((k) => ({
      b: o[(p.id + k) % o.length].id,
      r: k == 2 && p.r < 4.7 ? 4 : 5,
      c: REV[(p.id + k * 2) % REV.length],
      s: p.sk.split(' / ')[0],
      replies: [],
    }));
  });
  return {
    ses: [],
    fin: [
      { p: 2, r: 0, k: 1 },
      { p: 4, r: 0, k: 2 },
    ],
    fk: 2,
    given: [{ p: 5, r: 4, c: 'Great session!', replies: [{ n: 'Lukas Weber', av: 3, text: 'Thanks! I enjoyed our session too.' }] }],
    recv: [
      { p: 3, r: 5, c: 'Great teacher, very clear! Explained loops with real examples and was patient with every question.', replies: [] },
      { p: 1, r: 4, c: 'Patient and fun.', replies: [] },
      { p: 4, r: 5, c: 'Learned so much in one hour.', replies: [] },
    ],
    pub,
    fav: {},
    req: {},
    msgs,
    blocked: [],
    pv: { online: 1, loc: 1, prof: 1 },
    dark: 0,
    push: 1,
  };
}
