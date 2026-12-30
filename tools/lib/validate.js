// Contrôles d'intégrité du contenu : schémas, ids, liens, chapitres, doublons, réponses de QCM, barèmes.
import fs from 'node:fs';
import path from 'node:path';
import { COLLECTIONS, ROOT } from './io.js';
import { speechKey } from '../../js/core/speech.js';

const KINDS = new Set(['cloze', 'calc', 'ecr', 'formule']);
const ID = {
  lessons: /^l(\d+)-\d{3,}$/,
  notes: /^ue(\d+)-\d+$/,
  cards: /^[fc](\d+)-\d{3,}$/,
  qcm: /^q-ue(\d+)-\d+$/,
  cases: /^cp(\d+)-\d{3,}$/,
  exams: /^ex(\d+)-\d{3,}$/,
  synth: /^sy(\d+)-\d{3,}$/,
  glossary: /^g(\d+)-\d{3,}$/,
};
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const isStr = (v) => typeof v === 'string' && v.trim().length > 0;
const words = (s) => String(s).trim().split(/\s+/).length;
const norm = (s) => String(s).toLowerCase().replace(/\s+/g, ' ').trim();

export function validate(all) {
  const errors = [], warnings = [];
  const err = (m) => errors.push(m);
  const warn = (m) => warnings.push(m);
  const ids = new Map();
  const counts = {};

  if (!all.meta || !all.meta.ues) err('data/meta.json : champ « ues » manquant');
  const ues = (all.meta && all.meta.ues) || {};

  // Les cartes peuvent renvoyer vers une fiche d'une autre UE (ex. réserve légale vue en UE 10 et en UE 2).
  const noteIds = new Set(Object.values(all.collections).flatMap((c) => c.notes.map((n) => n.id)));
  const chapters = checkProgramme(all.programme || {}, ues, err);

  for (const ue of Object.keys(all.collections)) {
    if (!ues[ue]) err('UE ' + ue + ' : dossier présent mais absent de meta.json');
    const col = all.collections[ue];
    const seenQ = new Map();

    for (const kind of COLLECTIONS) {
      counts[kind] = (counts[kind] || 0) + col[kind].length;
      col[kind].forEach((it, i) => {
        const where = 'UE ' + ue + ' ' + kind + '[' + i + '] ' + (it.id || '(sans id)');
        if (!isStr(it.id)) { err(where + ' : id manquant'); return; }
        const m = ID[kind].exec(it.id);
        if (!m) err(where + ' : format d\'id invalide');
        else if (Number(m[1]) !== Number(ue)) err(where + ' : l\'id ne correspond pas à l\'UE ' + ue);
        if (ids.has(it.id)) err(where + ' : id en double (déjà dans ' + ids.get(it.id) + ')');
        ids.set(it.id, 'UE ' + ue + ' ' + kind);
        if (Number(it.ue) !== Number(ue)) err(where + ' : champ ue = ' + it.ue + ' mais fichier de l\'UE ' + ue);
        if (it.d != null && !isStr(it.d)) err(where + ' : champ d invalide');
        if (it.hp != null && it.hp !== 1) err(where + ' : hp (hors programme) vaut 1 ou est absent');
        if (it.ch != null && !chapters.has(ue + ':' + it.ch)) err(where + ' : chapitre inconnu (' + it.ch + ')');
        if (it.chs != null && !(Array.isArray(it.chs) && new Set([it.ch, ...it.chs]).size === it.chs.length + 1 && it.chs.every((c) => chapters.has(ue + ':' + c)))) err(where + ' : chs (autres chapitres) invalide');
        // Une carte sans chapitre hérite de celui de sa fiche ; les autres éléments doivent en porter un.
        if (it.ch == null && !it.hp && chapters.size && hasChapters(chapters, ue) && !inherits(kind, it, col)) warn(where + ' : sans chapitre');
        checkItem(kind, it, where, { err, warn, noteIds, seenQ, ue, chapters });
      });
    }
  }

  checkExamsFile(all.epreuves || {}, ues, err);
  (all.links || []).forEach((l, i) => {
    if (!isStr(l.titre) || !isStr(l.cat) || !/^https:\/\//.test(l.url || '')) err('links.json[' + i + '] : titre, rubrique ou URL https invalide');
  });
  checkAudio(all, err, warn);
  return { errors, warnings, counts };
}

// audio.json : cours enregistrés par tools/voix.py. Un enregistrement périmé n'est pas une erreur : la voix du téléphone le remplace.
function checkAudio(all, err, warn) {
  const recordings = all.audio || [];
  const lessons = new Map(Object.values(all.collections).flatMap((c) => c.lessons).map((l) => [l.id, l]));
  const listed = new Set();
  recordings.forEach((r) => {
    const l = lessons.get(r.id), where = 'audio.json ' + r.id, file = path.join(ROOT, 'audio', String(r.f));
    if (!l) { err(where + ' : cours inconnu'); return; }
    if (listed.has(r.f)) err(where + ' : fichier en double');
    listed.add(r.f);
    if (!fs.existsSync(file)) err(where + ' : fichier absent (' + r.f + ')');
    else if (fs.statSync(file).size !== r.s) err(where + ' : taille différente du fichier');
    if (r.k !== speechKey(l)) { warn(where + ' : cours modifié depuis, relance tools/voix.py'); return; }
    const spots = (r.m || []).map((m) => m[1]);
    if (!spots.length || spots.some((at) => (at === 'retenir' || at === 'pieges' ? !(l[at] || []).length : l.blocks[at] == null))) err(where + ' : repère inconnu');
    if ((r.m || []).some((m, i) => m[0] >= r.t || (i && m[0] <= r.m[i - 1][0]))) err(where + ' : repères dans le désordre');
  });
  if (recordings.length) lessons.forEach((l) => { if (!recordings.some((r) => r.id === l.id)) warn('cours ' + l.id + ' : sans enregistrement'); });
  const dir = path.join(ROOT, 'audio');
  if (fs.existsSync(dir)) fs.readdirSync(dir).forEach((f) => { if (!listed.has(f)) err('audio/' + f + ' : fichier inutile'); });
}

const hasChapters = (chapters, ue) => [...chapters].some((k) => k.startsWith(ue + ':'));
const inherits = (kind, it, col) => kind === 'exams' || (kind === 'cards' && it.n && col.notes.some((n) => n.id === it.n && (n.ch || n.hp)));

// programme.json : { ue: { parts: [{ id, title }], chapters: [{ id, part, title, comp, notions, limits }] } }
function checkProgramme(programme, ues, err) {
  const keys = new Set();
  Object.keys(programme).forEach((ue) => {
    if (!ues[ue]) { err('programme.json : UE ' + ue + ' inconnue'); return; }
    const parts = new Set((programme[ue].parts || []).map((p) => p.id));
    (programme[ue].chapters || []).forEach((c, i) => {
      const where = 'programme.json UE ' + ue + ' chapitre[' + i + '] ' + (c.id || '');
      if (!isStr(c.id) || !isStr(c.title)) err(where + ' : id ou title manquant');
      if (keys.has(ue + ':' + c.id)) err(where + ' : id en double');
      keys.add(ue + ':' + c.id);
      if (!parts.has(c.part)) err(where + ' : partie inconnue (' + c.part + ')');
      ['comp', 'notions', 'limits'].forEach((k) => { if (c[k] != null && !(Array.isArray(c[k]) && c[k].every(isStr))) err(where + ' : ' + k + ' doit être une liste de textes'); });
    });
  });
  return keys;
}

// epreuves.json : une entrée par UE + « session » (calendrier et règles communes)
function checkExamsFile(epreuves, ues, err) {
  Object.keys(epreuves).forEach((k) => {
    const e = epreuves[k];
    if (k === 'session') {
      const i = e.inscriptions;
      if (i && !(DAY.test(i.from) && DAY.test(i.to) && i.from <= i.to && isStr(i.text))) err('epreuves.json : inscriptions invalides');
      return;
    }
    if (!ues[k]) err('epreuves.json : UE ' + k + ' inconnue');
    if (e.date && !DAY.test(e.date)) err('epreuves.json : date invalide pour l\'UE ' + k);
    ['start', 'end'].forEach((x) => { if (e[x] && !/^\d{2}:\d{2}$/.test(e[x])) err('epreuves.json : ' + x + ' invalide pour l\'UE ' + k); });
    if (typeof e.calc !== 'boolean') err('epreuves.json : calc (calculatrice autorisée) manquant pour l\'UE ' + k);
    const texts = (x) => Array.isArray(x) && x.length > 0 && x.every(isStr);
    ['jury', 'conseils'].forEach((x) => { if (!texts(e[x])) err('epreuves.json : ' + x + ' invalide pour l\'UE ' + k); });
    if (!(e.annales && texts(e.annales.garder) && texts(e.annales.sauter) && isStr(e.annales.savoir))) err('epreuves.json : annales invalides pour l\'UE ' + k);
  });
}

function checkItem(kind, it, where, { err, warn, noteIds, seenQ, ue, chapters }) {
  switch (kind) {
    case 'lessons':
      if (!isStr(it.ch)) err(where + ' : ch manquant');
      else if (seenQ.has('l:' + it.ch)) err(where + ' : deux cours pour le chapitre ' + it.ch);
      seenQ.set('l:' + it.ch, it.id);
      if (!(it.minutes > 0)) err(where + ' : minutes manquant');
      checkBlocks(it.blocks, where, err);
      ['retenir', 'pieges'].forEach((k) => { if (it[k] != null && !(Array.isArray(it[k]) && it[k].every(isStr))) err(where + ' : ' + k + ' invalide'); });
      break;
    case 'notes':
      if (!isStr(it.q) || !isStr(it.a)) err(where + ' : q/a manquant');
      break;
    case 'cards': {
      if (it.kind != null && !KINDS.has(it.kind)) err(where + ' : kind inconnu « ' + it.kind + ' »');
      if (it.kind === 'cloze') {
        if (!isStr(it.t)) { err(where + ' : texte à trous (t) manquant'); break; }
        if (!/\{\{[\s\S]+?\}\}/.test(it.t)) err(where + ' : aucun trou {{…}}');
        if ((it.t.match(/\{\{/g) || []).length !== (it.t.match(/\}\}/g) || []).length) err(where + ' : accolades déséquilibrées');
        if (it.q != null || it.a != null) warn(where + ' : q/a inutiles pour une carte à trous (dérivés de t)');
      } else {
        if (!isStr(it.q) || !isStr(it.a)) { err(where + ' : q/a manquant'); break; }
        const k = norm(it.q);
        if (seenQ.has(k)) err(where + ' : question en double avec ' + seenQ.get(k));
        else seenQ.set(k, it.id);
        if (words(it.q) > 28) warn(where + ' : question longue (' + words(it.q) + ' mots)');
        if (words(it.a) > 32) warn(where + ' : réponse longue (' + words(it.a) + ' mots)');
      }
      if (it.n != null && !noteIds.has(it.n)) err(where + ' : fiche liée introuvable (' + it.n + ')');
      break;
    }
    case 'qcm': {
      if (!isStr(it.q) || !isStr(it.expl)) err(where + ' : q/expl manquant');
      if (!Array.isArray(it.choices) || it.choices.length < 2 || it.choices.length > 6 || !it.choices.every(isStr)) { err(where + ' : choices invalide'); break; }
      if (new Set(it.choices.map(norm)).size !== it.choices.length) err(where + ' : choix en double');
      if (!Number.isInteger(it.answer) || it.answer < 0 || it.answer >= it.choices.length) err(where + ' : answer hors limites');
      break;
    }
    case 'cases': {
      if (!isStr(it.title) || !(isStr(it.enonce) || Array.isArray(it.enonce))) err(where + ' : title/enonce manquant');
      if (![1, 2, 3].includes(it.level)) err(where + ' : level doit valoir 1, 2 ou 3');
      if (Array.isArray(it.enonce)) checkBlocks(it.enonce, where, err);
      checkQuestions(it.questions, where, err);
      (it.tables || []).forEach((t, j) => checkTable(t, where + ' table ' + (j + 1), err));
      break;
    }
    case 'exams': {
      if (!isStr(it.title) || !(it.minutes > 0)) err(where + ' : title/minutes manquant');
      if (!Array.isArray(it.dossiers) || !it.dossiers.length) { err(where + ' : dossiers manquants'); break; }
      let total = 0;
      it.dossiers.forEach((d, i) => {
        const w = where + ' dossier ' + (i + 1);
        if (!isStr(d.title)) err(w + ' : title manquant');
        checkBlocks(Array.isArray(d.enonce) ? d.enonce : [d.enonce], w, err);
        (d.tables || []).forEach((t, j) => checkTable(t, w + ' table ' + (j + 1), err));
        checkQuestions(d.questions, w, err, true);
        (d.questions || []).forEach((q, j) => {
          total += Number(q.points) || 0;
          if (q.ch != null && !chapters.has(ue + ':' + q.ch)) err(w + ' question ' + (j + 1) + ' : chapitre inconnu (' + q.ch + ')');
        });
      });
      if (Math.abs(total - 20) > 0.001) err(where + ' : le barème totalise ' + Math.round(total * 100) / 100 + ' points au lieu de 20');
      break;
    }
    case 'synth': {
      if (!isStr(it.title)) err(where + ' : title manquant');
      if (!(it.sections && it.sections.length) && !(it.tables && it.tables.length)) err(where + ' : ni sections ni tables');
      (it.sections || []).forEach((s, j) => { if (!isStr(s.h) || !Array.isArray(s.items) || !s.items.length || !s.items.every(isStr)) err(where + ' : section ' + (j + 1) + ' invalide'); });
      (it.tables || []).forEach((t, j) => checkTable(t, where + ' table ' + (j + 1), err));
      (it.notes || []).forEach((n) => { if (!noteIds.has(n)) err(where + ' : fiche liée introuvable (' + n + ')'); });
      break;
    }
    case 'glossary': {
      if (!isStr(it.term) || !isStr(it.def)) { err(where + ' : term/def manquant'); break; }
      const k = 'g:' + norm(it.term);
      if (seenQ.has(k)) err(where + ' : terme en double avec ' + seenQ.get(k));
      else seenQ.set(k, it.id);
      break;
    }
  }
}

function checkQuestions(list, where, err, needPoints) {
  if (!Array.isArray(list) || !list.length) { err(where + ' : questions manquantes'); return; }
  list.forEach((q, j) => {
    if (!isStr(q.q) || !(isStr(q.a) || Array.isArray(q.a))) err(where + ' : question ' + (j + 1) + ' sans q/a');
    else if (/^\d+(\.\d+|\.|\)) /.test(q.q)) err(where + ' : question ' + (j + 1) + ' déjà numérotée par l\'affichage');
    if (Array.isArray(q.a)) checkBlocks(q.a, where + ' question ' + (j + 1), err);
    if (needPoints && !(q.points > 0)) err(where + ' : question ' + (j + 1) + ' sans points');
    if (q.bareme != null) checkMarks(q, where + ' question ' + (j + 1), err);
  });
}

// Barème détaillé : « 1 pt : règle », « 0,5 pt : conclusion »… dont le total doit faire les points de la question.
function checkMarks(q, where, err) {
  if (!Array.isArray(q.bareme) || !q.bareme.every(isStr)) { err(where + ' : bareme invalide'); return; }
  const marks = q.bareme.map((l) => /^(\d+(?:,\d+)?) pts? : /.exec(l));
  if (marks.some((m) => !m)) { err(where + ' : ligne de barème sans « x pt : »'); return; }
  const sum = marks.reduce((a, m) => a + Number(m[1].replace(',', '.')), 0);
  if (Math.abs(sum - q.points) > 0.001) err(where + ' : barème détaillé de ' + sum + ' points pour une question sur ' + q.points);
}

function checkTable(t, where, err) {
  if (!t || !Array.isArray(t.header) || !t.header.length || !Array.isArray(t.rows) || !t.rows.length) { err(where + ' : tableau invalide'); return; }
  t.rows.concat(t.foot ? [t.foot] : []).forEach((r, i) => { if (!Array.isArray(r) || r.length !== t.header.length) err(where + ' : ligne ' + (i + 1) + ' de largeur différente de l\'en-tête'); });
}

// Blocs de contenu structuré : voir blocks() dans js/ui/components.js.
export function checkBlocks(list, where, err) {
  if (!Array.isArray(list) || !list.length) { err(where + ' : contenu (blocs) manquant'); return; }
  list.forEach((b, i) => {
    const w = where + ' bloc ' + (i + 1);
    if (isStr(b)) return;
    if (!b || typeof b !== 'object') { err(w + ' : bloc vide ou invalide'); return; }
    const keys = Object.keys(b);
    if (keys.length !== 1) { err(w + ' : un bloc a une seule clé (' + keys.join(', ') + ')'); return; }
    const [k] = keys, v = b[k];
    if (['h', 'f', 'x', 'w'].includes(k)) { if (!isStr(v)) err(w + ' : texte manquant'); }
    else if (k === 'ul' || k === 'ol') { if (!Array.isArray(v) || !v.length || !v.every(isStr)) err(w + ' : liste invalide'); }
    else if (k === 't') checkTable(v, w, err);
    else if (k === 'e') checkEntry(v, w, err);
    else err(w + ' : type de bloc inconnu « ' + k + ' »');
  });
}

// Écriture comptable : débit = crédit. Les montants sont des textes au format français.
const amount = (s) => (s === '' || s == null ? 0 : Number(String(s).replace(/[\s\u00a0\u202f€]/g, '').replace(',', '.')));
function checkEntry(e, where, err) {
  if (!e || !Array.isArray(e.lignes) || !e.lignes.length || !e.lignes.every((l) => Array.isArray(l) && l.length === 4)) { err(where + ' : écriture invalide'); return; }
  const sum = (i) => e.lignes.reduce((a, l) => a + amount(l[i]), 0);
  const d = sum(2), c = sum(3);
  if (Number.isNaN(d) || Number.isNaN(c)) err(where + ' : montant illisible dans l\'écriture');
  else if (Math.abs(d - c) > 0.005) err(where + ' : écriture déséquilibrée (débit ' + d + ', crédit ' + c + ')');
}
