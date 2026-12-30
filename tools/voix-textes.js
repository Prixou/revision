// Texte à enregistrer, lu par tools/voix.py : { id, ue, k, lines: [{ at, phrases }] } pour chaque cours.
import { lessonLines, speechKey } from '../js/core/speech.js';
import { phrases } from './lib/diction.js';
import { loadAll } from './lib/io.js';

const lessons = Object.values(loadAll().collections).flatMap((c) => c.lessons);
process.stdout.write(JSON.stringify(lessons.map((l) => ({
  id: l.id, ue: l.ue, k: speechKey(l), lines: lessonLines(l).map(({ at, text }) => ({ at, phrases: phrases(text) })),
}))));
