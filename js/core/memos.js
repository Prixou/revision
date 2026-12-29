// Carnet personnel : une note libre par chapitre, cas pratique ou sujet blanc.
// state.memos = { clé: { t: texte, at: jour } } ; la clé est celle du chapitre (« 7:3.4 ») ou l'identifiant du cas ou du sujet.

export function setMemo(state, key, text, day) {
  const t = String(text || '').trim();
  if (t) state.memos[key] = { t, at: day };
  else delete state.memos[key];
}

// Élément auquel la note est rattachée ; null s'il n'existe plus dans le contenu.
export function memoSource(cat, key) {
  const c = cat.chapterByKey(key);
  if (c) return { type: 'chapter', key, ue: String(c.ue), title: c.title };
  const find = (list, type) => { const x = list.find((e) => e.id === key); return x ? { type, key, ue: String(x.ue), title: x.title } : null; };
  return find(cat.cases, 'case') || find(cat.exams, 'mock');
}

// Notes d'une UE (ou de toutes) : la plus récente d'abord. Une note dont l'élément a disparu reste visible sous « Toutes ».
export function memosFor(cat, state, ue = '') {
  return Object.keys(state.memos)
    .map((key) => Object.assign({ key, type: '', ue: '', title: 'Ancien contenu' }, memoSource(cat, key), { text: state.memos[key].t, at: state.memos[key].at }))
    .filter((m) => !ue || m.ue === String(ue))
    .sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
}
