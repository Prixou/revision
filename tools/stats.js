// Statistiques du contenu ; --readme met à jour le tableau du README (entre les repères stats).
import fs from 'node:fs';
import path from 'node:path';
import { GENERATORS } from '../js/gen/index.js';
import { ROOT, loadAll } from './lib/io.js';

const all = loadAll();
const ues = Object.keys(all.collections);
const row = (ue) => {
  const c = all.collections[ue];
  const kinds = {};
  c.cards.forEach((x) => { const k = x.kind || 'q'; kinds[k] = (kinds[k] || 0) + 1; });
  return {
    ue, name: all.meta.ues[ue], kinds, chapters: ((all.programme[ue] || {}).chapters || []).length,
    lessons: c.lessons.length, notes: c.notes.length, cards: c.cards.length, qcm: c.qcm.length, gens: GENERATORS.filter((g) => String(g.ue) === ue).length,
    cases: c.cases.length, exams: c.exams.length, synth: c.synth.length, glossary: c.glossary.length,
  };
};
const rows = ues.map(row);
const sum = (k) => rows.reduce((a, r) => a + r[k], 0);
const kindTotal = (k) => rows.reduce((a, r) => a + (r.kinds[k] || 0), 0);

const COLUMNS = [['chapters', 'Chapitres'], ['lessons', 'Cours'], ['notes', 'Fiches'], ['cards', 'Flashcards'], ['qcm', 'QCM'], ['gens', 'Exercices'], ['cases', 'Cas'], ['exams', 'Sujets blancs'], ['synth', 'Synthèses'], ['glossary', 'Lexique']];
const table = [
  '| UE | Matière | ' + COLUMNS.map((c) => c[1]).join(' | ') + ' |',
  '|----|---------|' + COLUMNS.map(() => '---:|').join(''),
  ...rows.map((r) => `| ${r.ue} | ${r.name} | ` + COLUMNS.map((c) => r[c[0]]).join(' | ') + ' |'),
  '| | **Total** | ' + COLUMNS.map((c) => `**${sum(c[0])}**`).join(' | ') + ' |',
].join('\n');
const kinds = `Types de flashcards : ${kindTotal('q')} questions, ${kindTotal('cloze')} à trous, ${kindTotal('calc')} calculs, ${kindTotal('ecr')} écritures et méthodes, ${kindTotal('formule')} formules.`;
const block = `<!-- stats:start -->\n${table}\n\n${kinds}\n<!-- stats:end -->`;

if (process.argv.includes('--readme')) {
  const f = path.join(ROOT, 'README.md');
  const text = fs.readFileSync(f, 'utf8');
  if (!/<!-- stats:start -->[\s\S]*<!-- stats:end -->/.test(text)) { console.error('Repères stats absents du README.'); process.exit(1); }
  fs.writeFileSync(f, text.replace(/<!-- stats:start -->[\s\S]*<!-- stats:end -->/, block));
  console.log('README mis à jour.');
} else {
  console.log(block);
}
