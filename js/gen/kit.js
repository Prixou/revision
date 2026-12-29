// Outils communs aux générateurs d'exercices : hasard à graine, formats français, vérification des réponses.
//
// Un générateur est un objet { id, ue, ch, title, level, make(r) }. `make` renvoie :
//   enonce   : blocs (voir ui/components.js) ;
//   fields   : réponses attendues — num(...), choice(...) ou account(...) ;
//   solution : blocs du corrigé pas à pas ;
//   d        : (facultatif) règle datée.
import { seeded } from '../core/random.js';

const NBSP = '\u00a0';

export function roundTo(x, dec = 0) {
  const k = 10 ** dec;
  return Math.round((x + Number.EPSILON * Math.sign(x)) * k) / k;
}

// 1234567.5 → « 1 234 567,5 » (espaces insécables)
export function fr(x, dec = 0) {
  const v = roundTo(x, dec);
  const [int, frac] = Math.abs(v).toFixed(dec).split('.');
  return (v < 0 ? '−' : '') + int.replace(/\B(?=(\d{3})+(?!\d))/g, NBSP) + (frac ? ',' + frac : '');
}
// Décimales affichées seulement si elles existent (12,5 mais 12).
export function frx(x, dec = 2) { return fr(x, dec).replace(/(,\d*?)0+$/, '$1').replace(/,$/, ''); }
export const eur = (x, dec = 0) => fr(x, dec) + NBSP + '€';
export const pct = (x, dec = 2) => frx(100 * x, dec) + NBSP + '%';

// Hasard à graine : une même graine redonne le même énoncé (utile pour refaire un exercice ou signaler une erreur).
export function rand(seed) {
  const next = seeded(seed);
  const int = (min, max, step = 1) => min + step * Math.floor(next() * (Math.floor((max - min) / step) + 1));
  const pick = (list) => list[Math.floor(next() * list.length)];
  return {
    next, int, pick,
    chance: (p) => next() < p,
    sample(list, n) {
      const a = list.slice(), out = [];
      while (out.length < n && a.length) out.push(a.splice(Math.floor(next() * a.length), 1)[0]);
      return out;
    },
  };
}

// Petits outils de calcul partagés par les exercices.
export const sum = (list) => list.reduce((a, b) => a + b, 0);
export const signed = (x, dec = 0) => (x > 0 ? '+' : '') + fr(x, dec);
// Unité, décimales et tolérance d'une réponse : num('Durée', 12, unit('jours')).
export const unit = (u, dec = 0, tol) => ({ unit: u, dec, tol });

// Fonction de répartition de la loi normale centrée réduite (Abramowitz et Stegun, 26.2.17).
export function normal(t) {
  const x = Math.abs(t), k = 1 / (1 + 0.2316419 * x);
  const p = Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI) * k * (0.31938153 + k * (-0.356563782 + k * (1.781477937 + k * (-1.821255978 + k * 1.330274429))));
  return t >= 0 ? 1 - p : p;
}

const COMPANIES = ['Alizé', 'Belmont', 'Corvina', 'Delta Bois', 'Ecolys', 'Fournil Morel', 'Garance', 'Hélios', 'Isara', 'Jurabois', 'Kerval', 'Lumina', 'Mistral', 'Norvia', 'Orphée', 'Pastel', 'Quintessens', 'Rivage', 'Sorbier', 'Tilia', 'Ursa', 'Valmy', 'Zéphyr'];
const FORMS = ['la SAS ', 'la SARL ', 'la SA '];
export const company = (r, forms = FORMS) => r.pick(forms) + r.pick(COMPANIES);
export const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------- Blocs d'énoncé et de corrigé ----------

// Tableau de chiffres : les nombres sont mis au format français, `dec` décimales au plus.
const cell = (dec) => (c) => (typeof c === 'number' ? frx(c, dec) : c);
export function table(header, rows, { caption, foot, dec = 0 } = {}) {
  const t = { header, rows: rows.map((r) => r.map(cell(dec))), num: 1 };
  if (caption) t.caption = caption;
  if (foot) t.foot = foot.map(cell(dec));
  return { t };
}

// Écriture comptable : lignes [compte, libellé, débit, crédit], montants en nombres (0 ou absent = vide).
export function entry(titre, lignes, dec = 0) {
  const amount = (x) => (x ? fr(x, dec) : '');
  return { e: { titre, lignes: lignes.filter((l) => l[2] || l[3]).map(([c, l, d, k]) => [c, l, amount(d), amount(k)]) } };
}

// ---------- Réponses attendues ----------

// Nombre. `dec` : décimales attendues ; la tolérance par défaut accepte les écarts d'arrondi.
export function num(label, value, { unit = '€', dec = 0, tol } = {}) {
  return { type: 'num', label, value: roundTo(value, dec), unit, dec, tol: tol != null ? tol : Math.max(1.01 * 10 ** -dec, Math.abs(value) * 0.0005) };
}
export function choice(label, options, value) { return { type: 'choice', label, options, value }; }
// Numéro de compte : `accept` liste les numéros admis (le plus précis d'abord).
export function account(label, ...accept) { return { type: 'account', label, accept, value: accept[0] }; }

// « 1 234,56 € », « 1234.56 » ou « 12 jours » → nombre ; null si la saisie n'en est pas un.
export function parseNumber(text) {
  const s = String(text).replace(/[\s\u00a0\u202f€%]/g, '').replace(/[a-zà-ÿ]+$/i, '').replace(/[−–]/g, '-').replace(/^\((.+)\)$/, '-$1').replace(',', '.');
  return /^[-+]?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : null;
}

export function isRight(field, input) {
  if (input == null || input === '') return false;
  if (field.type === 'choice') return Number(input) === field.value;
  if (field.type === 'account') return field.accept.includes(String(input).trim());
  const v = parseNumber(input);
  return v != null && Math.abs(v - field.value) <= field.tol;
}

export function answerText(field) {
  if (field.type === 'choice') return field.options[field.value];
  if (field.type === 'account') return field.value;
  return frx(field.value, field.dec) + (field.unit ? NBSP + field.unit : '');
}

// Construit l'exercice d'un générateur pour une graine donnée.
export function build(gen, seed) { return Object.assign({ seed }, gen.make(rand(seed))); }
