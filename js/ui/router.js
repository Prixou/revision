// Routage par hash (#/route?cle=valeur) et constructeurs d'URL.

export function parseHash(hash) {
  const [path, query = ''] = hash.replace(/^#\/?/, '').split('?');
  const params = {};
  query.split('&').forEach((kv) => {
    if (!kv) return;
    const p = kv.split('=');
    params[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || '');
  });
  return { name: path || 'home', params };
}

export function hashOf(base, obj) {
  const q = [];
  Object.keys(obj).forEach((k) => { if (obj[k]) q.push(k + '=' + encodeURIComponent(obj[k])); });
  return base + (q.length ? '?' + q.join('&') : '');
}

export const hrefs = {
  home: () => '#/',
  plan: () => '#/plan',
  stats: () => '#/stats',
  settings: () => '#/settings',
  programme: (ue) => hashOf('#/prog', { ue }),
  chapter: (k) => hashOf('#/ch', { k }),
  review: (p = {}) => hashOf('#/review', p),        // { mode, ue, ch, kind }
  train: (ue) => hashOf('#/train', { ue }),
  quiz: (p = {}) => hashOf('#/quiz', p),            // { mode, ue, ch }
  exercises: (p = {}) => hashOf('#/ex', p),         // { ue, id, seed }
  cases: (p = {}) => hashOf('#/cases', p),          // { ue, level, id }
  mocks: (p = {}) => hashOf('#/mock', p),           // { ue, id }
  resources: (ue) => hashOf('#/res', { ue }),
  notes: (ue, q) => hashOf('#/notes', { ue, q }),
  essential: (ue) => hashOf('#/essentiel', { ue }),
  synth: (ue, id) => hashOf('#/synth', { ue, id }),
  formulas: (ue, q) => hashOf('#/formulas', { ue, q }),
  glossary: (ue, q) => hashOf('#/glossary', { ue, q }),
  cards: (ue, q) => hashOf('#/cards', { ue, q }),
  exams: (ue) => hashOf('#/exams', { ue }),
  links: (ue) => hashOf('#/links', { ue }),
  memos: (ue) => hashOf('#/memos', { ue }),
  search: (q) => hashOf('#/search', { q }),
};

// Redirige les anciennes adresses (#/cards?mode=notes...) vers les nouvelles pages.
export function legacyRedirect(name, params) {
  if (name === 'cards' && params.mode === 'notes') return hrefs.notes(params.ue);
  if (name === 'cards' && params.mode === 'formules') return hrefs.formulas(params.ue);
  return null;
}

// Onglet de la barre du bas qui correspond à une route.
export const TAB_OF = {
  home: 'home', plan: 'home',
  prog: 'prog', ch: 'prog',
  review: 'review',
  train: 'train', quiz: 'train', ex: 'train', cases: 'train', mock: 'train',
  res: 'res', cards: 'res', notes: 'res', formulas: 'res', glossary: 'res', synth: 'res', essentiel: 'res',
  exams: 'res', links: 'res', memos: 'res', search: 'res', stats: 'res', settings: 'res',
};
