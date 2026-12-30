// Catalogue du contenu : programme (chapitres), cours, fiches, cartes, QCM, cas, sujets blancs, synthèses, lexique.
// Le contenu vit dans data/ (JSON). Ce module le charge et fournit les requêtes de lecture.
import { maskCloze, revealCloze } from './cloze.js';
import { essentialKey, lessonKey } from './speech.js';

const UE_COLLECTIONS = ['lessons', 'notes', 'cards', 'qcm', 'cases', 'exams', 'synth', 'glossary'];
const GLOBAL_FILES = { 'meta.json': 'meta', 'programme.json': 'programme', 'epreuves.json': 'epreuves', 'links.json': 'links', 'audio.json': 'audio' };

// Temps moyen d'étude par élément (minutes) : sert à répartir les chapitres dans le plan de révision.
const MINUTES = { note: 1.2, qcm: 0.7, gen: 4 };

function chapterKey(ue, id) { return ue + ':' + id; }

// Une carte à trous est stockée sous forme de texte source (t) ; q et a en sont dérivés.
export function normalizeCard(raw) {
  if (raw.kind !== 'cloze') return Object.assign({}, raw);
  return Object.assign({}, raw, { cloze: true, q: maskCloze(raw.t), a: revealCloze(raw.t) });
}

export function kindOf(c) { return c.cloze ? 'cloze' : (c.kind || ''); }

function matchesKind(c, kind) {
  if (!kind) return true;
  if (kind === 'q') return !kindOf(c);
  return kindOf(c) === kind;
}

// Lit data/manifest.json puis tous les fichiers qu'il liste. `fetchJson(path)` renvoie le JSON.
// Les fichiers sont lus en parallèle mais fusionnés dans l'ordre du manifeste (ordre stable).
export async function loadRaw(fetchJson, manifestUrl) {
  const manifest = await fetchJson(manifestUrl);
  const files = await Promise.all(manifest.files.map(async (path) => ({ path, data: await fetchJson(path) })));
  const raw = { meta: null, programme: {}, epreuves: {}, links: [], audio: [] };
  UE_COLLECTIONS.forEach(k => { raw[k] = []; });
  files.forEach(({ path, data }) => {
    const base = path.split('/').pop();
    if (GLOBAL_FILES[base]) { raw[GLOBAL_FILES[base]] = data; return; }
    const kind = base.replace(/\.json$/, '');
    if (UE_COLLECTIONS.includes(kind)) raw[kind].push(...data);
  });
  return { raw, version: manifest.version };
}

// `gens` : exercices chiffrés (js/gen), rattachés aux chapitres comme le reste du contenu.
export function createCatalog(raw, gens = []) {
  const meta = raw.meta || { ues: {}, short: {} };
  const ues = meta.ues || {};
  const known = (x) => !!ues[x.ue];
  const all = {};
  UE_COLLECTIONS.forEach((k) => { all[k] = (raw[k] || []).filter(known); });
  all.cards = all.cards.map(normalizeCard);
  all.gens = gens.filter(known);

  // Une carte sans chapitre hérite du chapitre de sa fiche de cours, et de son statut « hors programme ».
  const noteIndex = new Map(all.notes.map((n) => [n.id, n]));
  all.cards.forEach((c) => {
    const n = c.ch ? null : noteIndex.get(c.n);
    if (!n || String(n.ue) !== String(c.ue)) return;
    if (n.ch) c.ch = n.ch;
    if (n.hp && c.hp == null) c.hp = n.hp;
  });

  // Hors programme (hp) : consultable dans les ressources, mais jamais proposé en révision.
  const scoped = {};
  ['cards', 'qcm', 'cases'].forEach((k) => { scoped[k] = all[k].filter((x) => !x.hp); });

  const byUe = (list, ue) => (ue ? list.filter((x) => String(x.ue) === String(ue)) : list);
  // Un cas pratique peut couvrir d'autres chapitres que le sien (chs).
  const byCh = (list, ue, ch) => (ch ? byUe(list, ue).filter((x) => x.ch === ch || (x.chs || []).includes(ch)) : byUe(list, ue));

  // Chapitres du programme officiel, dans l'ordre, avec le contenu rattaché et le temps d'étude estimé.
  const chapters = [];
  Object.keys(ues).forEach((ue) => ((raw.programme[ue] || {}).chapters || []).forEach((c) => {
    const pick = (k) => byCh(scoped[k] || all[k], ue, c.id);
    const lesson = pick('lessons')[0] || null;
    const count = { notes: pick('notes').filter((n) => !n.hp).length, qcm: pick('qcm').length, cards: pick('cards').length, gens: pick('gens').length };
    chapters.push(Object.assign({}, c, {
      ue, key: chapterKey(ue, c.id), lesson, count,
      load: (lesson ? lesson.minutes || 20 : 0) + count.notes * MINUTES.note + count.qcm * MINUTES.qcm + count.gens * MINUTES.gen,
    }));
  }));
  const chapterIndex = new Map(chapters.map((c) => [c.key, c]));
  const recordings = raw.audio || [];
  const recorded = (id, key) => recordings.find((r) => r.id === id && r.k === key) || null;

  return {
    meta,
    ues,
    short: meta.short || {},
    programme: raw.programme || {},
    epreuves: raw.epreuves || {},
    links: raw.links || [],
    recordings,
    // Enregistrement du cours d'un chapitre, s'il correspond encore au texte.
    recordingFor(c) { return c.lesson ? recorded(c.lesson.id, lessonKey(c.lesson, c.title)) : null; },
    // L'essentiel d'une UE : chapitres qui ont des points à retenir, et leur enregistrement d'un seul tenant.
    essentialFor(ue) {
      const list = chapters.filter((c) => c.ue === String(ue) && c.lesson && (c.lesson.retenir || []).length);
      return { chapters: list, track: list.length ? recorded('e' + ue, essentialKey(list)) : null };
    },
    notes: all.notes, cards: scoped.cards, allCards: all.cards, qcm: scoped.qcm, cases: scoped.cases,
    exams: all.exams, synth: all.synth, glossary: all.glossary, gens: all.gens, lessons: all.lessons, chapters,
    ueKeys: Object.keys(ues),
    ueLabel(ue) { return ues[ue] ? 'UE ' + ue + ' · ' + ues[ue] : 'UE ' + ue; },
    ueShort(ue) { return 'UE ' + ue + ' · ' + ((meta.short || {})[ue] || ues[ue] || ''); },
    hasUe(ue) { return !!ues[ue]; },
    note(id) { return noteIndex.get(id) || null; },
    chapter(ue, id) { return chapterIndex.get(chapterKey(ue, id)) || null; },
    chapterByKey(key) { return chapterIndex.get(key) || null; },
    // Chapitres couverts par un cas : le sien, puis les autres.
    chaptersOf(x) { return [x.ch].concat(x.chs || []).map((id) => chapterIndex.get(chapterKey(x.ue, id))).filter(Boolean); },
    calculator(ue) { return !!(raw.epreuves[ue] || {}).calc; },
    chaptersFor: (ue) => chapters.filter((c) => c.ue === String(ue)),
    notesFor: (ue, ch) => byCh(all.notes, ue, ch),
    qcmFor: (ue, ch) => byCh(scoped.qcm, ue, ch),
    casesFor: (ue, ch) => byCh(scoped.cases, ue, ch),
    examsFor: (ue) => byUe(all.exams, ue),
    synthFor: (ue, ch) => byCh(all.synth, ue, ch),
    glossaryFor: (ue, ch) => byCh(all.glossary, ue, ch),
    gensFor: (ue, ch) => byCh(all.gens, ue, ch),
    // Les cartes personnelles (stockées dans la progression) s'ajoutent aux cartes du catalogue.
    cardsFor(ue, kind, custom = [], ch = '') {
      return byCh(scoped.cards.concat(custom.filter(known)), ue, ch).filter(c => matchesKind(c, kind));
    },
  };
}
