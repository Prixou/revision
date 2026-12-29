// Progression de l'utilisateur, enregistrée dans localStorage (stockage injectable pour les tests).
import { DEFAULT_SETTINGS, STATE_VERSION, STORAGE_KEY } from '../config.js';
import { upgradeProgress } from './srs.js';

export function emptyState() {
  return {
    v: STATE_VERSION,
    custom: [],      // cartes personnelles
    progress: {},    // flashcards : mémoire et échéances (voir srs.js)
    qcm: {},         // { id: { ok, ko, last, good } }
    log: {}, days: {}, // journal quotidien (voir journal.js)
    chapters: {},    // chapitres étudiés : { clé: { s: séances faites, done, date } }
    gen: {},         // exercices chiffrés : { id: { n, ok, last, run } }
    cases: {},       // cas pratiques : { id: { ok, tries, last } }
    mocks: [],       // sujets blancs notés : { id, ue, date, note, max, detail }
    draft: null,     // sujet blanc en cours
    exams: {},       // dates d'épreuves modifiées par l'utilisateur
    hidden: {},      // cartes suspendues
    flags: {},       // éléments signalés : { id: commentaire }
    memos: {},       // carnet personnel (voir memos.js)
    notes20: {},     // notes déjà acquises (simulateur)
    settings: {},
    backupAt: '',
  };
}

export function isValidBackup(d) {
  return !!d && typeof d === 'object' && Array.isArray(d.custom);
}

// Complète une sauvegarde plus ancienne et convertit la progression de la version 1.
export function migrate(data) {
  const state = Object.assign(emptyState(), data);
  if ((data.v || 1) < 2) {
    Object.keys(state.progress).forEach((id) => { state.progress[id] = upgradeProgress(state.progress[id]); });
    Object.keys(state.log).forEach((day) => { if (!state.days[day]) state.days[day] = { cards: state.log[day] }; });
    state.v = STATE_VERSION;
  }
  return state;
}

export function createStore(storage, key = STORAGE_KEY) {
  let state = emptyState();
  let failed = false;
  try {
    const raw = storage && storage.getItem(key);
    if (raw) state = migrate(JSON.parse(raw));
  } catch (e) { /* stockage indisponible ou corrompu : on travaille en mémoire */ }

  return {
    get state() { return state; },
    get settings() { return Object.assign({}, DEFAULT_SETTINGS, state.settings); },
    // Vrai si la dernière écriture a échoué (quota, navigation privée) : l'interface prévient l'utilisateur.
    get failed() { return failed; },
    setSettings(patch) { state.settings = Object.assign({}, state.settings, patch); this.save(); },
    save() {
      try { storage && storage.setItem(key, JSON.stringify(state)); failed = !storage; } catch (e) { failed = true; }
    },
    replace(data) { state = migrate(data); this.save(); },
    resetProgress() {
      const keep = { custom: state.custom, exams: state.exams, settings: state.settings, notes20: state.notes20, flags: state.flags, memos: state.memos };
      state = Object.assign(emptyState(), keep);
      this.save();
    },
  };
}
