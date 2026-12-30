// Textes à enregistrer, lus par tools/voix.py : [{ id, ue, k, lines: [{ at, phrases }] }].
import { phrases } from './lib/diction.js';
import { loadAll } from './lib/io.js';
import { spokenTexts } from './lib/spoken.js';

const texts = spokenTexts(loadAll()).map((t) => ({ ...t, lines: t.lines.map(({ at, text }) => ({ at, phrases: phrases(text) })) }));
process.stdout.write(JSON.stringify(texts));
