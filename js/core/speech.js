// Lecture à voix haute : un cours devient une suite de phrases faciles à dire. Logique pure, sans navigateur.
// Deux voix : l'enregistrement du cours (tools/voix.py), sinon la voix du téléphone, qui lit des passages courts.

const MAX = 180; // au-delà, certains téléphones coupent la phrase en cours de route
const PER_MINUTE = 850; // caractères lus en une minute, à vitesse normale

// Sigles prononcés comme des mots, écrits comme on les dit ; tous les autres sont épelés.
const SPOKEN = {
  ADEME: 'adème', BODACC: 'bodac', CAF: 'caf', CUMP: 'cump', ET: 'et', GAEC: 'gaec', GEPP: 'gepp', INPI: 'inpi', ISO: 'iso',
  LED: 'led', LOLF: 'lolf', MAIF: 'maïf', MEDAF: 'médaf', PACTE: 'pacte', PEPS: 'peps', PERT: 'pert', PESTEL: 'pestel',
  SCIC: 'scic', SCOP: 'scop', SEB: 'seb', SMIC: 'smic', SWOT: 'swot', TIR: 'tir', VAN: 'vanne', VRIN: 'vrine',
};
const ROMAN = { II: '2', III: '3', IV: '4' };
const POWERS = '⁰¹²³⁴⁵⁶⁷⁸⁹';

const power = (run) => (run === '²' ? ' au carré' : run === '³' ? ' au cube' : ' puissance ' + run.split('').map((c) => (c === '⁻' ? 'moins ' : c === 'ⁿ' ? 'n' : POWERS.indexOf(c))).join(''));
const acronym = (all, before, word) => before + (SPOKEN[word] || ROMAN[word] || word.split('').join(' '));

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

// Lignes d'un cours, dans l'ordre de lecture : [{ at, text }]. `at` repère ce qui est lu : « titre », le numéro du bloc, « retenir » ou « pieges ».
export function lessonLines(lesson, title) {
  const out = [];
  const add = (at, list) => list.forEach((s) => String(s).split('\n').forEach((text) => out.push({ at, text })));
  add('titre', [title + '.']);
  lesson.blocks.forEach((b, i) => add(i, say(b)));
  if ((lesson.retenir || []).length) add('retenir', ['À retenir.'].concat(lesson.retenir));
  if ((lesson.pieges || []).length) add('pieges', ['Erreurs fréquentes.'].concat(lesson.pieges));
  return out;
}

// L'essentiel d'une UE : titre, points à retenir et erreurs fréquentes de chaque chapitre. Ici, `at` est l'identifiant du cours.
export function essentialLines(chapters) {
  return chapters.flatMap((c) => lessonLines(c.lesson, c.title).filter(({ at }) => typeof at === 'string').map(({ text }) => ({ at: c.lesson.id, text })));
}

// Passages courts pour la voix du téléphone.
export function speechParts(lines) {
  return lines.flatMap(({ at, text }) => chunks(speakable(text)).map((t) => ({ at, text: t })));
}

// Empreintes des textes lus : un enregistrement ne sert que si son texte n'a pas changé depuis.
export const lessonKey = ({ blocks, retenir, pieges }, title) => fingerprint([title, blocks, retenir, pieges]);
export const essentialKey = (chapters) => fingerprint(chapters.map((c) => [c.lesson.id, c.title, c.lesson.retenir, c.lesson.pieges]));
function fingerprint(content) {
  const text = JSON.stringify(content);
  let x = 0x811c9dc5; // FNV-1a
  for (let i = 0; i < text.length; i++) x = Math.imul(x ^ text.charCodeAt(i), 0x01000193) >>> 0;
  return x.toString(36);
}

export function speechMinutes(parts) {
  return Math.max(1, Math.round(parts.reduce((n, p) => n + p.text.length, 0) / PER_MINUTE));
}
