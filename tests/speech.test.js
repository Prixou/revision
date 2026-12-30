// Lecture à voix haute : texte rendu prononçable et découpé.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chunks, essentialKey, essentialLines, lessonKey, lessonLines, speakable, speechMinutes, speechParts } from '../js/core/speech.js';
import { loadAll } from '../tools/lib/io.js';
import { spokenTexts } from '../tools/lib/spoken.js';

test('speakable : nombres, symboles et sigles deviennent des mots', () => {
  assert.equal(speakable('**CA** = 12 000 € × 20 %'), 'C A égale 12000 € fois 20 %');
  assert.equal(speakable('Résultat : −1 250 k€ ; la VAN et la CA12'), 'Résultat : moins 1250 milliers d\'euros ; la vanne et la C A12');
  assert.equal(speakable('(1 + t)⁻⁶ ≥ 0'), '(1 plus t) puissance moins 6 supérieur ou égal à 0');
  assert.equal(speakable('M. Rivière, art. 1727 du CGI, titre II'), 'Monsieur Rivière, article 1727 du C G I, titre 2');
  assert.equal(speakable('En 2026 100 salariés commandent Q*'), 'En 2026 100 salariés commandent Q étoile');
});

test('chunks : coupe en fin de phrase, sans rien perdre', () => {
  const text = 'Une première phrase assez courte. Une deuxième phrase, un peu plus longue que la première. Fin.';
  const parts = chunks(text, 50);
  assert.ok(parts.every((p) => p.length <= 50));
  assert.equal(parts[0], 'Une première phrase assez courte.');
  assert.equal(parts.join(' '), text);
  assert.deepEqual(chunks('x'.repeat(12), 5), ['xxxxx', 'xxxxx', 'xx']);
});

test('chaque cours et l\'essentiel de chaque UE se lisent, sans symbole technique', () => {
  const all = loadAll(), texts = spokenTexts(all);
  const lessons = Object.values(all.collections).flatMap((c) => c.lessons.map((l) => l.id));
  assert.deepEqual(texts.map((t) => t.id), lessons.concat(Object.keys(all.collections).map((ue) => 'e' + ue)));
  texts.forEach(({ id, lines }) => {
    const parts = speechParts(lines);
    assert.ok(parts.length > 10 && speechMinutes(parts) >= 2, id + ' : trop court');
    parts.forEach((p) => {
      assert.ok(p.text && p.text.length <= 180, id + ' : passage vide ou trop long');
      assert.ok(!/^[:;,]|[×÷−=→≥≤≈√±⁻*^{}]|undefined|\[object/.test(p.text), id + ' : ' + p.text);
    });
  });
});

test('un cours commence par son titre ; l\'essentiel n\'en garde que la fin', () => {
  const lesson = { id: 'l2-001', blocks: ['Un texte.'], retenir: ['Une règle.'], pieges: ['Une erreur.'] }, chapter = { title: 'Le bail', lesson };
  assert.deepEqual(lessonLines(lesson, 'Le bail').map((x) => x.at), ['titre', 0, 'retenir', 'retenir', 'pieges', 'pieges']);
  assert.deepEqual(essentialLines([chapter]).map((x) => x.text), ['Le bail.', 'À retenir.', 'Une règle.', 'Erreurs fréquentes.', 'Une erreur.']);
  assert.ok(essentialLines([chapter]).every((x) => x.at === 'l2-001'));
});

test('l\'empreinte change avec le texte lu, et seulement avec lui', () => {
  const lesson = { id: 'l2-001', blocks: ['Un texte.'], retenir: ['Une règle.'], pieges: [] }, copy = JSON.parse(JSON.stringify(lesson));
  const chapter = (l, title = 'Le bail') => [{ title, lesson: l }];
  assert.equal(lessonKey(lesson, 'Le bail'), lessonKey(copy, 'Le bail'));
  assert.notEqual(lessonKey(lesson, 'Le bail'), lessonKey(lesson, 'Le bail commercial'));
  assert.notEqual(lessonKey(lesson, 'Le bail'), lessonKey({ ...lesson, blocks: ['Un autre texte.'] }, 'Le bail'));
  assert.equal(essentialKey(chapter(lesson)), essentialKey(chapter({ ...lesson, blocks: ['Un autre texte.'] })));
  assert.notEqual(essentialKey(chapter(lesson)), essentialKey(chapter({ ...lesson, retenir: ['Une autre règle.'] })));
});
