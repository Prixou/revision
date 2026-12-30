// Diction de la voix enregistrée : nombres, comptes et sigles écrits comme on les dit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { diction, phrases, reference, words } from '../tools/lib/diction.js';
import { loadAll } from '../tools/lib/io.js';
import { spokenTexts } from '../tools/lib/spoken.js';

test('words : nombres en toutes lettres', () => {
  const cases = { 0: 'zéro', 21: 'vingt et un', 71: 'soixante et onze', 80: 'quatre-vingts', 81: 'quatre-vingt-un', 99: 'quatre-vingt-dix-neuf', 200: 'deux cents',
    201: 'deux cent un', 1000: 'mille', 2026: 'deux mille vingt-six', 80000: 'quatre-vingt mille', 200000: 'deux cent mille', 1000000: 'un million', 3400000: 'trois millions quatre cent mille' };
  Object.entries(cases).forEach(([n, text]) => assert.equal(words(Number(n)), text));
});

test('reference : numéros de compte lus comme au cabinet', () => {
  assert.equal(reference('607'), 'six cent sept');
  assert.equal(reference('4456'), 'quarante-quatre cinquante-six');
  assert.equal(reference('44566'), 'quarante-quatre cinq cent soixante-six');
});

test('diction : montants, dates, articles et symboles', () => {
  const cases = {
    'La TVA est de 12 500 €, soit 20 % de 62 500 €.': 'La té-vé-a est de douze mille cinq cents euros, soit vingt pour cent de soixante-deux mille cinq cents euros.',
    'Débiter le **44566**, créditer le 607': 'Débiter le quarante-quatre cinq cent soixante-six, créditer le six cent sept.',
    'Du 1er janvier au 31/12/N : 9/12 de 1 200,50 €': 'Du premier janvier au trente et un décembre enne, neuf douzièmes de mille deux cents euros cinquante.',
    'Article 1832 du Code civil ; article L. 225-38': 'Article mille huit cent trente-deux du Code civil. Article elle deux cent vingt-cinq tiret trente-huit.',
    '3,5 M€, 12 k€ et 2 000 000 €': 'Trois virgule cinq millions d\'euros, douze mille euros et deux millions d\'euros.',
    'À l\'IS (25 %), le CO₂ : q² + 20q': 'À l\'i-esse, vingt-cinq pour cent, le cé-o deux, ku au carré plus vingt ku.',
    'P(T > t) = 1 − Π(t)': 'Pé de grand té supérieur à petit té, égale un moins pi de petit té.',
    '1 fois en 21 semaines': 'Une fois en vingt et une semaines.',
    'ISO 9001 et ISO 31000': 'Iso neuf mille un et iso trente et un mille.',
    'Le cœur du métier, au BOFiP : Lewin et Thévenet': 'Le cœur du métier, au Bofip, Lévine et Thévenais.',
    'IR : barème. L\'IS : 25 %. Pas d\'IR à l\'IS': 'Impôt sur le revenu, barème. L\'impôt sur les sociétés, vingt-cinq pour cent. Pas d\'impôt sur le revenu à l\'i-esse.',
    'Option pour l\'IR ou l\'IS, IRPP': 'Option pour l\'ii-erre ou l\'i-esse, ii-erre-pé-pé.',
  };
  Object.entries(cases).forEach(([from, to]) => assert.equal(diction(from), to));
});

test('tous les cours se disent sans chiffre ni symbole', () => {
  spokenTexts(loadAll()).forEach(({ id, lines }) => lines.forEach(({ text }) => {
    const list = phrases(text);
    assert.ok(list.length, id + ' : ligne muette : ' + text);
    list.forEach((s) => assert.match(s, /^[A-ZÀ-ÖØ-ÞŒ][\p{L} ,.?!'’-]*[.?!]$/u, id));
  }));
});
