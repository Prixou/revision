// Lecture à voix haute : texte rendu prononçable et découpé.
import test from 'node:test';
import assert from 'node:assert/strict';
import { chunks, lessonLines, lessonSpeech, speakable, speechKey, speechMinutes } from '../js/core/speech.js';
import { loadAll } from '../tools/lib/io.js';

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

test('lessonSpeech : tous les cours se lisent, sans symbole technique', () => {
  const { collections } = loadAll();
  Object.values(collections).flatMap((c) => c.lessons).forEach((l) => {
    const parts = lessonSpeech(l);
    assert.ok(parts.length > 10, l.id + ' : trop court');
    parts.forEach((p) => {
      assert.ok(p.text && p.text.length <= 180, l.id + ' : passage vide ou trop long');
      assert.ok(!/^[:;,]|[×÷−=→≥≤≈√±⁻*^{}]|undefined|\[object/.test(p.text), l.id + ' : ' + p.text);
      assert.ok(p.at === 'retenir' || p.at === 'pieges' || l.blocks[p.at] != null, l.id + ' : repère inconnu');
    });
    assert.ok(speechMinutes(parts) >= 2, l.id);
  });
});

test('speechKey : change dès que le cours change', () => {
  const l = { blocks: ['Un texte.'], retenir: ['Une règle.'], pieges: [] };
  assert.equal(speechKey(l), speechKey(JSON.parse(JSON.stringify(l))));
  assert.notEqual(speechKey(l), speechKey({ ...l, retenir: ['Une autre règle.'] }));
  assert.deepEqual(lessonLines(l).map((x) => x.at), [0, 'retenir', 'retenir']);
});
