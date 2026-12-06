
const $ = (s) => document.querySelector(s);

const e = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const av = (i, s = 48, x = '') =>
  i == null
    ? `<i class="av e ${x}" style="width:${s}px;height:${s}px"></i>`
    : `<i class="av ${x}" style="width:${s}px;height:${s}px;background-position:-${(i % 5) * s}px -${((i / 5) | 0) * s}px;background-size:${5 * s}px ${4 * s}px"></i>`;

const me = () => av(S.me.av, 40);

const pp = (id) => P.find((p) => p.id == id);

function toast(t) {
  const d = document.createElement('div');
  d.className = 'tt';
  d.textContent = t;
  $('#ph').append(d);
  setTimeout(() => d.remove(), 1800);
}


const ok = (t) => t && F.pw1 && F.pw1.length >= 8;
const str = (p) => {
  p = p || '';
  return (p.length >= 8) + /\d/.test(p) + /[A-Z]/.test(p) + /[^\w]/.test(p);
};

function ageFrom(dob) {
  const d = new Date(dob);
  if (isNaN(d)) return '';
  const n = new Date();
  let age = n.getFullYear() - d.getFullYear();
  if (n.getMonth() < d.getMonth() || (n.getMonth() == d.getMonth() && n.getDate() < d.getDate())) age--;
  return age > 0 && age < 120 ? String(age) : '';
}
