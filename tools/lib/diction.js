// Diction de la voix enregistrée : une ligne de cours devient un texte écrit comme on le dit
// (nombres en lettres, sigles épelés, numéros de compte lus deux chiffres par deux chiffres, comme au cabinet).
import { speakable } from '../../js/core/speech.js';

const UNITS = 'zéro un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize'.split(' ');
const TENS = ['', 'dix', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante', 'quatre-vingt', 'quatre-vingt'];
const MONTHS = 'janvier février mars avril mai juin juillet août septembre octobre novembre décembre'.split(' ');
const PARTS = { 2: 'demi', 3: 'tiers', 4: 'quart', 5: 'cinquième', 6: 'sixième', 10: 'dixième', 12: 'douzième' };
const ORDINALS = { 1: 'premier', 2: 'deuxième', 3: 'troisième', 4: 'quatrième', 5: 'cinquième', 6: 'sixième', 7: 'septième', 8: 'huitième', 9: 'neuvième', 10: 'dixième' };

// `end` : « cents » et « quatre-vingts » ne prennent un s qu'en fin de nombre.
function below100(n, end) {
  if (n < 17) return UNITS[n];
  const ten = Math.floor(n / 10), unit = n % 10;
  if (ten === 7 || ten === 9) return TENS[ten] + (n === 71 ? ' et ' : '-') + below100(10 + unit, end);
  if (!unit) return TENS[ten] + (ten === 8 && end ? 's' : '');
  return TENS[ten] + (unit === 1 && ten > 1 && ten < 8 ? ' et ' : '-') + UNITS[unit];
}
function below1000(n, end) {
  const hundreds = Math.floor(n / 100), rest = n % 100;
  if (!hundreds) return below100(rest, end);
  return (hundreds > 1 ? UNITS[hundreds] + ' ' : '') + 'cent' + (rest ? ' ' + below100(rest, end) : hundreds > 1 && end ? 's' : '');
}

// Entier en toutes lettres.
export function words(n) {
  const out = [];
  [[1e9, 'milliard'], [1e6, 'million']].forEach(([size, name]) => {
    const k = Math.floor(n / size);
    if (k) out.push(words(k) + ' ' + name + (k > 1 ? 's' : ''));
    n %= size;
  });
  const thousands = Math.floor(n / 1000), rest = n % 1000;
  if (thousands) out.push((thousands > 1 ? below1000(thousands, false) + ' ' : '') + 'mille');
  if (rest || !out.length) out.push(below1000(rest, true));
  return out.join(' ');
}

const pairs = (digits) => digits.match(/\d\d?/g).map((p) => (p.length > 1 && p[0] === '0' ? 'zéro ' : '') + words(Number(p))).join(' ');

// « 0,05 » : zéro virgule zéro cinq ; au-delà de trois décimales, on lit deux chiffres par deux chiffres.
function decimals(digits) {
  if (!Number(digits)) return '';
  if (digits.length > 3) return ' virgule ' + pairs(digits);
  const zeros = /^0*/.exec(digits)[0].length;
  return ' virgule ' + 'zéro '.repeat(zeros) + words(Number(digits.slice(zeros)));
}
function amount(text) {
  const [whole, part = ''] = text.replace(/ /g, '').split(',');
  return words(Number(whole)) + decimals(part);
}
// Compte ou imprimé fiscal : 607 « six cent sept », 4456 « quarante-quatre cinquante-six », 44566 « quarante-quatre cinq cent soixante-six ».
export function reference(digits) {
  if (digits.length < 4) return words(Number(digits));
  if (digits.length === 5) return words(Number(digits.slice(0, 2))) + ' ' + (digits[2] === '0' ? pairs('0' + digits.slice(3)) : words(Number(digits.slice(2))));
  return pairs(digits);
}
function euros(text) {
  const [whole, cents] = text.replace(/ /g, '').split(',');
  const of = /(million|milliard)s?$/.test(words(Number(whole))) && !cents ? ' d\'' : ' ';
  if (!cents || !Number(cents)) return words(Number(whole)) + of + (Number(whole) < 2 ? 'euro' : 'euros');
  if (cents.length > 2) return amount(text) + ' euros';
  const c = words(Number(cents.padEnd(2, '0')));
  return Number(whole) ? words(Number(whole)) + (Number(whole) < 2 ? ' euro ' : ' euros ') + c : c + ' centimes';
}
function fraction(a, b) {
  if (!PARTS[b]) return words(a) + ' sur ' + words(b);
  return words(a) + ' ' + PARTS[b] + (a > 1 && b !== 3 ? 's' : '');
}

const N = '\\d{1,3}(?: \\d{3})+(?:,\\d+)?|\\d+(?:,\\d+)?'; // un nombre, avec ou sans espaces de milliers
const re = (before, after = '', flags = 'g') => new RegExp(before.replace('#', '(?<![\\d,])(' + N + ')') + after, flags);
const FEMININE = 'fois|actions?|parts?|années?|heures?|semaines?|pièces?|unités?|tonnes?|personnes?|obligations?|étapes?|voix|sociétés?|charges?|minutes?|journées?|tâches?|commandes?|créances?|phrases?|raisons?|règles?|conditions?|questions?';

// Mots que la voix lirait mal, écrits comme ils se disent.
const SAID = {
  BOFiP: 'Bofip', DGFiP: 'D G fip', 'CAC 40': 'Cac quarante', kWh: 'kilowattheures', donut: 'donutte', Donut: 'donutte',
  Geely: 'Jili', Lewin: 'Lévine', McGregor: 'Mac Gregor', Schein: 'Chaïne', Thévenet: 'Thévenais',
};

// Règles sur les nombres, dans cet ordre. « À-ſ » : toutes les lettres accentuées, et œ.
const NUMBERS = [
  [/[\s\u00a0\u2009\u202f]+/g, ' '], [new RegExp('(?<![\\wÀ-ſ])(' + Object.keys(SAID).join('|') + ')(?![\\wÀ-ſ])', 'g'), (w) => SAID[w]],
  [/\bimpots(?=\.gouv)/g, 'impôts'], [/\.gouv\b/g, ' point gouv'], [/\.fr\b/g, ' point F R'],
  [/\bln (?=[yAB])/g, 'logarithme de '], [/\*\*|[«»]/g, ''],
  // À l'oreille, « IR » en tête de phrase s'entend « hier », et « d'IS » « dièse » : le nom complet, alors.
  [/(^ ?|[.;?!] |\bd['’])(L['’])?I([RS])\b(?!['’-])/g, (all, before, the = '', c) => before + the + 'impôt sur ' + (c === 'R' ? 'le revenu' : 'les sociétés')],
  [/\[([^\];]+) ; ([^\];]+)\]/g, 'de $1 à $2'],
  [/\b(\d{1,2})\/(\d{1,2})\/(N|\d{4})\b/g, (all, d, m, y) => (d === '01' || d === '1' ? 'premier' : words(Number(d))) + ' ' + MONTHS[m - 1] + ' ' + y],
  [/\b((?:19|20)\d\d)\/(\d{3,4})\b/g, (all, y, n) => words(Number(y)) + ' barre ' + words(Number(n))],
  [/\b20\/80\b/g, 'vingt quatre-vingts'],
  [/(?<![\d,/])(\d{1,2})\/(\d{1,2})(?![\d,/])/g, (all, a, b) => fraction(Number(a), Number(b))],
  [/ \/ /g, ' divisé par '],
  [/\b1er\b/g, 'premier'], [/\b1re\b/g, 'première'], [/\b(\d{1,2})[eᵉ](?![a-zà-ſ^])/g, (all, n) => ORDINALS[n] || words(Number(n)) + 'ième'],
  [/½/g, 'un demi'],
  [/\b((?:1[89]|20)\d\d)-((?:1[89]|20)\d\d)\b/g, (all, a, b) => words(Number(a)) + ' à ' + words(Number(b))], // période
  [/\b((?:19|20)\d\d)-(0\d|\d\d)\b/g, (all, y, n) => words(Number(y)) + ' ' + pairs(n)], // règlement de l'ANC
  [/\b([LRD])\. ?(\d+)-(\d+)\b/g, (all, l, a, b) => l + ' ' + words(Number(a)) + ' tiret ' + words(Number(b))],
  [/\b(\d)\.(\d)([a-z]?)\b/g, (all, a, b, c) => words(Number(a)) + ' point ' + words(Number(b)) + (c ? ' ' + c : '')], // chapitre 2.1d
  [/(formulaires?|imprimés?|déclarations?|relevés?|tableaux?|annexes?) (\d{4})\b/gi, (all, w, n) => w + ' ' + reference(n)],
  [re('#', ' ?k€'), (all, n) => (/^\d{1,3}$/.test(n) ? words(Number(n)) + (n === '1' ? ' millier d\'euros' : ' mille euros') : amount(n) + ' milliers d\'euros')],
  [re('#', ' ?M€'), (all, n) => amount(n) + ' million' + (parseFloat(n) < 2 ? '' : 's') + ' d\'euros'],
  [re('#', ' ?€'), (all, n) => euros(n)],
  [re('#', ' ?%'), (all, n) => amount(n) + ' pour cent'], [re('#', ' ?‰'), (all, n) => amount(n) + ' pour mille'],
  [/(?<![\d,])(\d+) ?h ?(\d\d)\b/g, (all, a, b) => words(Number(a)) + ' heures ' + words(Number(b))],
  [re('#', ' ?h(?![\\wÀ-ſ])'), (all, n) => amount(n) + (parseFloat(n) < 2 ? ' heure' : ' heures')],
  [re('#', ' ?kg(?![\\wÀ-ſ])'), (all, n) => amount(n) + (parseFloat(n) < 2 ? ' kilo' : ' kilos')],
  [re('#', ' ?g(?![\\wÀ-ſ])'), (all, n) => amount(n) + (parseFloat(n) < 2 ? ' gramme' : ' grammes')],
  [/\(h\)/g, 'en heures'], [/\bg\/km\b/g, 'grammes par kilomètre'], [/\bkg\b/g, 'kilo'], [/\bkm\b/g, 'kilomètres'],
  [new RegExp('(?<![\\d,] ?)(\\d*1) (?=(?:' + FEMININE + ')\\b)', 'g'), (all, n) => (/(^|[^1])1$/.test(n) ? words(Number(n)) + 'e ' : words(Number(n)) + ' ')],
  [/(\b(?:articles?|art\.|L|R|D|ISO)\.? )(\d{4,})\b/g, (all, w, n) => w + words(Number(n))],
  [/(\d{4})-(?=[A-Z]\b)/g, (all, n) => reference(n) + ' '], // tableau 2058-A
  [/(?<!\d|\d,)(?!(?:1[789]|20)\d\d(?!\d))(\d{4,5})(?!\d|,\d| \d{3}(?!\d))/g, (all, n) => reference(n)], // compte, sauf une année
  [new RegExp('([A-Za-z]?)(?<![\\d,])(' + N + ')(?=([A-Za-z]?))', 'g'), (all, before, n, after) => before + (before && ' ') + amount(n) + (after && ' ')],
];

const LETTERS = {
  A: 'a', B: 'bé', C: 'cé', D: 'dé', E: 'eu', F: 'effe', G: 'gé', H: 'ache', I: 'i', J: 'ji', K: 'ka', L: 'elle', M: 'emme', N: 'enne', O: 'o', P: 'pé',
  Q: 'ku', R: 'erre', S: 'esse', T: 'té', U: 'u', V: 'vé', W: 'double vé', X: 'ixe', Y: 'i grec', Z: 'zède',
};
const GREEK = { α: 'alpha', β: 'bêta', σ: 'sigma', Σ: 'somme de', Π: 'pi', Δ: 'delta' };

// Ce qui reste après les symboles de la voix du téléphone : lettres isolées, ponctuation.
const FINISH = [
  [/ ?: ?\(/g, ' ('], [/\(([^()]*)\)/g, (all, inside) => '(' + inside.replace(/ ?; ?/g, ', ') + ')'], [/ ?; ?/g, '. '],
  [/[₀-₉]/g, (c) => ' ' + UNITS['₀₁₂₃₄₅₆₇₈₉'.indexOf(c)]],
  [/Π\(/g, 'pi de '], [/σ\(/g, 'sigma de '], [/[αβσΣΠΔ]/g, (c) => ' ' + GREEK[c] + ' '],
  [/\$/g, ' dollars'], [/€/g, ' euros'], [/%/g, ' pour cent'], [/S&P/g, 'Standard and Poors'], [/&/g, ' et '],
  [/(?<![\wÀ-ſ'’])([A-Z]) ?\((?=[a-zA-Z] ?[),;+]|[a-z][A-Z] )|(?<![\wÀ-ſ'’])([A-Z])\(/g, (all, a, b) => (a || b) + ' de '], // C(q), N(m ; σ), P(T ≤ t)
  [/(?<![\wÀ-ſ'’])Y(?= (?:a-t-il|échappe))/g, 'y'],
  [/(?<![\wÀ-ſ])a([XY])\b/g, 'a $1'], [/\b([RK])([efcd])\b/g, (all, a, b) => a + ' ' + b.toUpperCase()], // aX ; Re, Rf, Kc, Kd
  [/(?<![\wÀ-ſ])[A-Z](?: [A-Z])+(?![\wÀ-ſ'’])/g, (run) => run.split(' ').map((c) => LETTERS[c]).join('-')], // sigle épelé
  [/(?<![\wÀ-ſ])[A-Z](?![\wÀ-ſ'’])/g, (c) => LETTERS[c]], [/(?<![\wÀ-ſ-])i-(?=erre)/g, 'ii-'], // « à l'IR », pas « allière »
  [/(?<![\wÀ-ſ'’-])[b-xz](?![\wÀ-ſ'’-])/g, (c) => LETTERS[c.toUpperCase()]],
  [/\d+/g, (n) => ' ' + words(Number(n))],
  [/ ?[([] ?/g, ', '], [/ ?[)\]]/g, ','], [/ [–—-] /g, ', '], [/…/g, '.'], [/ ?: ?$/g, '.'], [/ ?: /g, ', '],
  [/\s+/g, ' '], [/ ([.,?!])/g, '$1'], [/,(?:\s*,)+/g, ','], [/,\s*([.?!])/g, '$1'], [/([.?!])(?:\s*[.?!])+/g, '$1'], [/([.?!])\s*,/g, '$1'], [/^[\s,.]+/, ''], [/[\s,]+$/, ''],
];

const run = (rules, text) => rules.reduce((s, [from, to]) => s.replace(from, to), text);

// « T » et « t » dans la même ligne : « grand té », « petit té ».
const LONE = /(?<![\p{L}\d'’])[B-XZb-xz](?![\p{L}\d'’])/gu;
function twins(text) {
  const seen = new Set(text.match(LONE));
  return text.replace(LONE, (c) => {
    const big = c.toUpperCase();
    return seen.has(big) && seen.has(c.toLowerCase()) ? (c === big ? 'grand ' : 'petit ') + c : c;
  });
}

// Une respiration avant chaque résultat d'un calcul en chaîne, et au milieu d'un long passage sans virgule :
// au-delà d'une cinquantaine de syllabes, le modèle peut sauter des mots.
const LONG = 170;
function breathe(text) {
  return text.replace(/[^.?!]+/g, (sentence) => {
    let n = 0;
    return sentence.replace(/,? égale /g, (m) => (n++ ? ', égale ' : m)).split(', ').map((part) => {
      if (part.length < LONG) return part;
      const spots = [...part.matchAll(/ (?=(?:et|ou|pour|afin|qui|que|dont|plus|moins|quand|si|dans|avec) )/g)].map((m) => m.index);
      const spot = spots.sort((a, b) => Math.abs(a - part.length / 2) - Math.abs(b - part.length / 2))[0];
      return spot ? part.slice(0, spot) + ',' + part.slice(spot) : part;
    }).join(', ');
  });
}

export function diction(text) {
  const s = breathe(run(FINISH, speakable(run(NUMBERS, twins(String(text)))))).replace(/(^|[.?!] )(\p{Ll})/gu, (all, before, c) => before + c.toUpperCase());
  return s && !/[.?!]$/.test(s) ? s + '.' : s;
}

// Phrases d'une ligne, regroupées jusqu'à `max` caractères : la voix garde une intonation naturelle.
export function phrases(text, max = 260) {
  const out = [];
  (diction(text).match(/[^.?!]+[.?!]+/g) || []).map((s) => s.trim()).forEach((s) => {
    const last = out.length - 1;
    if (last >= 0 && out[last].length + s.length < max) out[last] += ' ' + s;
    else out.push(s);
  });
  return out;
}
