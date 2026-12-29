import test from 'node:test';
import assert from 'node:assert/strict';
import { GENERATORS } from '../js/gen/index.js';
import { answerText, build, entry, fr, frx, isRight, num, parseNumber, pct, rand, table } from '../js/gen/kit.js';
import { checkBlocks } from '../tools/lib/validate.js';

const SEEDS = 200;

test('kit : formats français', () => {
  assert.equal(fr(1234567.5, 1), '1\u00a0234\u00a0567,5');
  assert.equal(fr(-1200), '−1\u00a0200');
  assert.equal(frx(12.5), '12,5');
  assert.equal(frx(1200), '1\u00a0200');
  assert.equal(pct(0.055), '5,5\u00a0%');
  assert.deepEqual(table(['a', 'b'], [['x', 1000.6]]).t.rows, [['x', '1\u00a0001']]);
  assert.deepEqual(entry('t', [['512', 'Banque', 10, 0], ['411', 'Clients', 0, 10], ['658', 'Écart', 0, 0]]).e.lignes.length, 2);
});

test('kit : lecture et vérification des réponses', () => {
  assert.equal(parseNumber('1 234,56 €'), 1234.56);
  assert.equal(parseNumber('−12'), -12);
  assert.equal(parseNumber('(250)'), -250);
  assert.equal(parseNumber('12 jours'), 12);
  assert.equal(parseNumber('abc'), null);
  const f = num('x', 1000.4);
  assert.ok(isRight(f, '1000') && isRight(f, '1 001') && !isRight(f, '1010') && !isRight(f, ''));
  assert.equal(rand(7).int(1, 100), rand(7).int(1, 100));
});

test('exercices : ids uniques et champs obligatoires', () => {
  const ids = GENERATORS.map((g) => g.id);
  assert.equal(new Set(ids).size, ids.length);
  GENERATORS.forEach((g) => {
    assert.match(g.id, new RegExp('^g' + g.ue + '-[a-z0-9-]+$'));
    assert.ok(g.title && g.ch && [1, 2, 3].includes(g.level), g.id);
  });
});

// Chaque exercice est tiré avec de nombreuses graines : énoncé et corrigé bien formés, écritures équilibrées,
// aucune valeur aberrante, et la réponse attendue est acceptée quand on la saisit comme un élève.
for (const g of GENERATORS) {
  test('exercice ' + g.id, () => {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const x = build(g, seed);
      const where = g.id + ' graine ' + seed;
      const errors = [];
      checkBlocks(x.enonce, where, (m) => errors.push(m));
      checkBlocks(x.solution, where, (m) => errors.push(m));
      assert.deepEqual(errors, []);
      const text = JSON.stringify([x.enonce, x.solution]);
      assert.ok(!/NaN|undefined|\bnull\b|Infinity|\[object/.test(text), where + ' : valeur aberrante dans le texte');
      assert.ok(x.fields.length >= 1, where);
      x.fields.forEach((f) => {
        if (f.type === 'num') {
          assert.ok(Number.isFinite(f.value) && f.tol > 0, where + ' : ' + f.label);
          assert.ok(isRight(f, answerText(f)), where + ' : réponse refusée pour ' + f.label);
        } else if (f.type === 'choice') assert.ok(f.options[f.value] != null, where + ' : ' + f.label);
        else assert.ok(f.accept.includes(f.value), where + ' : ' + f.label);
      });
      assert.deepEqual(build(g, seed), x, where + ' : énoncé non reproductible');
    }
  });
}
