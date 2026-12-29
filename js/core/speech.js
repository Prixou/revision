// Lecture à voix haute : un cours devient une suite de phrases courtes, faciles à dire. Logique pure, sans navigateur.

const MAX = 180; // au-delà, certains téléphones coupent la phrase en cours de route
const PER_MINUTE = 850; // caractères lus en une minute, à vitesse normale

// Sigles prononcés comme des mots ; tous les autres sont épelés.
const SPOKEN = new Set(('ADEME BODACC CAF CUMP ET GAEC GEPP INPI ISO LED LOLF MAIF MEDAF PACTE PEPS PERT PESTEL '
  + 'SCIC SCOP SEB SMIC SWOT TIR VAN VRIN').split(' '));
const ROMAN = { II: '2', III: '3', IV: '4' };
const POWERS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

const power = (run) => ' puissance ' + run.split('').map((c) => (c === '⁻' ? 'moins ' : c === 'ⁿ' ? 'n' : POWERS.indexOf(c))).join('');
const acronym = (all, before, word) => before + (SPOKEN.has(word) ? word.toLowerCase() : ROMAN[word] || word.split('').join(' '));

// Symboles et abréviations remplacés par des mots, dans cet ordre.
const RULES = [
  [/\*\*|[«»]/g, ''],
  [/(^|\D)(\d{1,3}(?:[ \u00a0\u202f]\d{3})+)(?!\d)/g, (all, before, n) => before + n.replace(/\D/g, '')], // 12 000 : « douze mille »
  [/k€/g, 'milliers d\'euros'], [/M€/g, 'millions d\'euros'], [/€\/(?=\S)/g, '€ par '],
  [/m²/g, 'mètres carrés'], [/[⁻ⁿ⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, power],
  [/\^/g, ' puissance '], [/\*/g, ' étoile '], [/√/g, 'racine carrée de '], [/±/g, ' plus ou moins '], [/≈/g, ' environ '],
  [/≥/g, ' supérieur ou égal à '], [/≤/g, ' inférieur ou égal à '], [/>/g, ' supérieur à '], [/</g, ' inférieur à '],
  [/×/g, ' fois '], [/÷/g, ' divisé par '], [/−/g, ' moins '], [/\+/g, ' plus '], [/=/g, ' égale '], [/→/g, ', '],
  [/n°/g, 'numéro'], [/\bart\./g, 'article'], [/\bex\./g, 'exemple'], [/\bet\/ou\b/g, 'et ou'],
  [/\bM\. (?=[A-ZÉ])/g, 'Monsieur '], [/\bMme /g, 'Madame '],
  [/(^|[^\wÀ-ÿ])([A-Z]{2,})(?![a-zA-ZÀ-ÿ])/g, acronym],
  [/\s+/g, ' '],
];

export function speakable(text) {
  return RULES.reduce((s, [from, to]) => s.replace(from, to), String(text)).trim();
}

// Coupe un texte long : de préférence en fin de phrase, sinon à une virgule, sinon entre deux mots.
export function chunks(text, max = MAX) {
  const out = [];
  let rest = text;
  while (rest.length > max) {
    const head = rest.slice(0, max);
    const end = Math.max(...['. ', '? ', '! ', ': ', '; '].map((mark) => head.lastIndexOf(mark)));
    const comma = head.lastIndexOf(', ');
    const cut = end > 0 ? end + 1 : comma > 0 ? comma + 1 : head.lastIndexOf(' ') > 0 ? head.lastIndexOf(' ') : max;
    out.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).replace(/^[\s:;,]+/, '');
  }
  return rest ? out.concat(rest) : out;
}

// Un tableau de textes se lit ligne par ligne ; un tableau de chiffres se regarde.
function table(t) {
  const title = t.caption ? t.caption + '. ' : '';
  if (t.num || t.header.length > 4) return [title + 'Un tableau est affiché à l\'écran.'];
  const row = (r) => (r.length === 2 ? r[0] + ' : ' + r[1]
    : [r[0]].concat(r.slice(1).map((c, i) => c && (t.header[i + 1] ? t.header[i + 1] + ' : ' : '') + c).filter(Boolean)).join('. '));
  return (title ? [title] : []).concat(t.rows.map(row));
}

function say(b) {
  if (typeof b !== 'object') return [b];
  if (b.h) return [b.h + '.'];
  if (b.ul) return b.ul;
  if (b.ol) return b.ol.map((x, i) => (i + 1) + '. ' + x);
  if (b.t) return table(b.t);
  if (b.e) return ['Écriture comptable' + (b.e.titre ? ' : ' + b.e.titre : '') + '. Regarde-la à l\'écran.'];
  if (b.f) return ['Formule : ' + b.f];
  if (b.x) return ['Exemple. ' + b.x];
  if (b.w) return ['Attention. ' + b.w];
  return [];
}

// Passages d'un cours : [{ at, text }]. `at` repère le bloc lu : son numéro, « retenir » ou « pieges ».
export function lessonSpeech(lesson) {
  const out = [];
  const add = (at, list) => list.forEach((s) => String(s).split('\n').forEach((line) => chunks(speakable(line)).forEach((text) => out.push({ at, text }))));
  lesson.blocks.forEach((b, i) => add(i, say(b)));
  if ((lesson.retenir || []).length) add('retenir', ['À retenir.'].concat(lesson.retenir));
  if ((lesson.pieges || []).length) add('pieges', ['Erreurs fréquentes.'].concat(lesson.pieges));
  return out;
}

export function speechMinutes(parts) {
  return Math.max(1, Math.round(parts.reduce((n, p) => n + p.text.length, 0) / PER_MINUTE));
}
