import test from 'node:test';
import assert from 'node:assert/strict';
import { parseBlocks, parseContent } from '../tools/lib/markup.js';

test('blocs : titres, listes, tableaux, écritures, encadrés', () => {
  const b = parseBlocks(['## Titre', 'Un paragraphe.', '- un', '- deux', '', '1. a', '2. b', '^ Légende', '|# Poste | N |', '| Ventes | 10 |', '|= Total | 10 |', '= a = b', '= c = d', '> exemple', '! attention', '€ Achat', '€ 607 | Achats | 100 | ', '€ 401 | Fournisseurs | | 100']);
  assert.deepEqual(b, [
    { h: 'Titre' }, 'Un paragraphe.', { ul: ['un', 'deux'] }, { ol: ['a', 'b'] },
    { t: { caption: 'Légende', header: ['Poste', 'N'], rows: [['Ventes', '10']], num: true, foot: ['Total', '10'] } },
    { f: 'a = b\nc = d' }, { x: 'exemple' }, { w: 'attention' },
    { e: { titre: 'Achat', lignes: [['607', 'Achats', '100', ''], ['401', 'Fournisseurs', '', '100']] } },
  ]);
});

test('cours : points à retenir et pièges à part', () => {
  const [l] = parseContent('lessons', '@ 2.1 | 20 | Règle 2026\nTexte\n+ retenu\n? piège\n@ 2.2 | 10\nAutre');
  assert.deepEqual(l, { ch: '2.1', minutes: 20, blocks: ['Texte'], retenir: ['retenu'], pieges: ['piège'], d: 'Règle 2026' });
});

test('QCM, cartes et cartes à trous', () => {
  const [q] = parseContent('qcm', '@ 1.1\nq Combien ?\n- 1\n* 2\n> Parce que.');
  assert.deepEqual(q, { ch: '1.1', q: 'Combien ?', choices: ['1', '2'], answer: 1, expl: 'Parce que.' });
  const cards = parseContent('cards', '@ 1.1 | ue2-01\nQ ? => R\ncalc: 1 + 1 ? => 2 ~~ Règle 2026\nLe {{trou}}.');
  assert.deepEqual(cards.map((c) => c.kind), [undefined, 'calc', 'cloze']);
  assert.equal(cards[1].d, 'Règle 2026');
  assert.throws(() => parseContent('cards', '@ 1.1\nsans réponse'));
});

test('sujets : dossiers, questions, barème', () => {
  const [e] = parseContent('exams', '@@ Sujet | 180\nc Lis tout.\nConsigne.\n# Dossier 1\nFaits.\n? 1,5 | 2.1 | Qui | quoi ?\nRéponse.\n* 1 pt : règle');
  assert.equal(e.conseil, 'Lis tout.');
  assert.deepEqual(e.dossiers[0].questions[0], { q: 'Qui | quoi ?', points: 1.5, ch: '2.1', a: ['Réponse.'], bareme: ['1 pt : règle'] });
});

test('cas pratiques : chapitres, thème, questions sans chapitre', () => {
  const [c] = parseContent('cases', '@@ Cas | 2 | 40 | 2.1 3.1b | Règle 2026\nt Thème\nc Relis.\nFaits.\n? 4 | Que faire ?\nCeci.\n* 4 pt : règle');
  assert.deepEqual(c, {
    ch: '2.1', chs: ['3.1b'], title: 'Cas', level: 2, minutes: 40, theme: 'Thème', d: 'Règle 2026', enonce: ['Faits.'],
    questions: [{ q: 'Que faire ?', points: 4, a: ['Ceci.'], bareme: ['4 pt : règle'] }], conseil: 'Relis.',
  });
});

test('texte simple : un titre de tableau sépare deux tableaux qui se suivent', () => {
  const blocks = parseBlocks(['| A | B |', '| 1 | 2 |', '^ Second', '|# C | D | E |', '| 3 | 4 | 5 |']);
  assert.equal(blocks.length, 2);
  assert.equal(blocks[1].t.caption, 'Second');
  assert.equal(blocks[1].t.header.length, 3);
});

test('écritures : chaque titre ouvre une nouvelle écriture, même sans ligne vide', () => {
  const blocks = parseBlocks(['€ 3 mars — facture', '€ 607 | Achats | 100 | ', '€ 401 | Fournisseurs | | 100', '€ 2 avril — paiement', '€ 401 | Fournisseurs | 100 | ', '€ 512 | Banque | | 100']);
  assert.deepEqual(blocks.map((b) => [b.e.titre, b.e.lignes.length]), [['3 mars — facture', 2], ['2 avril — paiement', 2]]);
});

test('tableaux : un sous-total reste à sa place, seule la dernière ligne « |= » devient le pied', () => {
  const [{ t }] = parseBlocks(['|# Poste | N |', '| Ventes | 10 |', '|= Marge | 4 |', '| Charges | 1 |', '|= Résultat | 3 |']);
  assert.deepEqual(t.rows, [['Ventes', '10'], ['**Marge**', '**4**'], ['Charges', '1']]);
  assert.deepEqual(t.foot, ['Résultat', '3']);
});

test('une ligne d\'en-tête numérique ouvre un nouveau tableau, même sans ligne vide', () => {
  const blocks = parseBlocks(['|# Poste | N |', '| Ventes | 10 |', '|= Total | 10 |', '|# Emploi | Calcul | N |', '| Réserve | 5 % | 1 |']);
  assert.equal(blocks.length, 2);
  assert.deepEqual(blocks[0].t.foot, ['Total', '10']);
  assert.deepEqual(blocks[1].t.header, ['Emploi', 'Calcul', 'N']);
});
