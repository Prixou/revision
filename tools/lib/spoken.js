// Tout ce qui s'enregistre : le cours de chaque chapitre (id du cours), puis l'essentiel de chaque UE (« e4 »).
import { createCatalog } from '../../js/core/catalog.js';
import { essentialKey, essentialLines, lessonKey, lessonLines } from '../../js/core/speech.js';
import { COLLECTIONS } from './io.js';

// `all` : résultat de loadAll(). Renvoie [{ id, ue, k : empreinte du texte, lines: [{ at, text }] }].
export function spokenTexts(all) {
  const flat = Object.fromEntries(COLLECTIONS.map((kind) => [kind, Object.values(all.collections).flatMap((c) => c[kind])]));
  const cat = createCatalog({ ...all, ...flat });
  const lessons = cat.chapters.filter((c) => c.lesson)
    .map((c) => ({ id: c.lesson.id, ue: Number(c.ue), k: lessonKey(c.lesson, c.title), lines: lessonLines(c.lesson, c.title) }));
  const essentials = cat.ueKeys.map((ue) => ({ ue, list: cat.essentialFor(ue).chapters })).filter(({ list }) => list.length)
    .map(({ ue, list }) => ({ id: 'e' + ue, ue: Number(ue), k: essentialKey(list), lines: essentialLines(list) }));
  return lessons.concat(essentials);
}
