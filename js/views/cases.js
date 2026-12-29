// Cas pratiques corrigés : énoncé, questions, correction à la demande, auto-évaluation.
import { h } from '../ui/dom.js';
import { blocks, chipRow, correction, ueChips, datedNote, flagButton, printButton, tableNode, emptyBox, plural } from '../ui/components.js';
import { hrefs } from '../ui/router.js';
import { MISTAKES, memoBox } from '../ui/memo.js';
import { today } from '../core/dates.js';
import { track } from '../core/journal.js';

const LEVELS = { 1: 'Facile', 2: 'Moyen', 3: 'Difficile' };
const levelLabel = (n) => LEVELS[n] || 'Moyen';

export function casesView(ctx, params) {
  const { cat, state } = ctx;
  const c = params.id ? cat.cases.find((x) => x.id === params.id) : null;
  if (c) return detail(ctx, c);

  const ue = cat.hasUe(params.ue) ? params.ue : '';
  const level = params.level || '';
  const go = (over) => { location.hash = hrefs.cases(Object.assign({ ue, level }, over)); };
  // Les cas jamais faits d'abord, puis ceux à retravailler, puis les réussis.
  const rank = (x) => { const r = state.cases[x.id]; return !r ? 1 : r.ok ? 2 : 0; };
  const list = cat.casesFor(ue).filter((x) => !level || String(x.level) === level)
    .map((x, i) => ({ x, i })).sort((a, b) => rank(a.x) - rank(b.x) || a.i - b.i).map((o) => o.x);
  const done = list.filter((x) => rank(x) === 2).length;

  ctx.render(h('div', null,
    h('h1', { class: 'page-title' }, 'Cas pratiques'),
    ueChips(cat, ue, (val) => go({ ue: val })),
    chipRow([{ key: '', label: 'Tous niveaux' }, { key: '1', label: 'Facile' }, { key: '2', label: 'Moyen' }, { key: '3', label: 'Difficile' }], level, (val) => go({ level: val })),
    list.length ? h('p', { class: 'muted small' }, list.length + ' cas · ' + plural(done, 'réussi')) : null,
    list.length
      ? h('div', { class: 'card-list' }, list.map((x) => h('a', { class: 'row link', href: hrefs.cases({ id: x.id }) },
          h('div', { class: 'row-main grow' },
            h('div', { class: 'flash-ue' }, cat.ueShort(x.ue) + ' · ' + levelLabel(x.level) + (x.minutes ? ' · ' + x.minutes + ' min' : '')),
            h('div', null, h('strong', null, ['🔁 ', '', '✅ '][rank(x)] + x.title)),
            x.theme ? h('div', { class: 'muted' }, x.theme) : null))))
      : emptyBox('Pas encore de cas pratique pour cette sélection.')));
  return {};
}

function detail(ctx, c) {
  const { cat, state, store } = ctx;
  const open = new Set();
  const chapters = cat.chaptersOf(c);

  function mark(ok) {
    const prev = state.cases[c.id] || { tries: 0 };
    state.cases[c.id] = { ok, tries: prev.tries + 1, last: today(ctx.now()) };
    track(state, ctx.now(), { cases: 1 });
    store.save();
    draw();
  }

  function draw() {
    const r = state.cases[c.id];
    ctx.render(h('div', null,
      h('a', { class: 'back', href: hrefs.cases({ ue: c.ue }) }, '← Tous les cas'),
      h('div', { class: 'flash-ue' }, cat.ueShort(c.ue) + ' · ' + levelLabel(c.level) + (c.minutes ? ' · ' + c.minutes + ' min' : '')),
      h('h1', { class: 'page-title' }, c.title),
      h('div', { class: 'case-text' }, blocks(c.enonce)),
      (c.tables || []).map(tableNode),
      datedNote(c),
      h('h2', null, 'Questions'),
      h('p', { class: 'muted small' }, 'Rédige ta réponse sur une feuille avant d\'ouvrir la correction.'),
      c.questions.map((q, i) => h('div', { class: 'case-q' },
        h('div', { class: 'case-qt' }, h('strong', null, (i + 1) + '. '), q.q, q.points ? h('span', { class: 'muted' }, ' (' + plural(q.points, 'pt') + ')') : null),
        open.has(i)
          ? correction(q)
          : h('button', { class: 'btn small', type: 'button', onclick: () => { open.add(i); draw(); } }, 'Voir la correction'))),
      c.conseil ? h('div', { class: 'info' }, h('strong', null, '💡 Pièges et conseils'), blocks(c.conseil)) : null,
      h('div', { class: 'card-tools' }, printButton('Imprimer'), flagButton(ctx, c.id)),
      h('h2', { class: 'no-print' }, 'Bilan'),
      r ? h('p', { class: 'muted' }, 'Dernier essai : ' + (r.ok ? 'réussi' : 'à retravailler') + ' · ' + plural(r.tries, 'essai')) : null,
      h('div', { class: 'duo' },
        h('button', { class: 'btn again', type: 'button', onclick: () => mark(false) }, '🔁 À retravailler'),
        h('button', { class: 'btn good', type: 'button', onclick: () => mark(true) }, '✅ Réussi')),
      memoBox(ctx, c.id, MISTAKES),
      chapters.length ? [h('h2', null, chapters.length > 1 ? 'Les cours à revoir' : 'Le cours à revoir'),
        h('div', { class: 'card-list' }, chapters.map((x) => h('a', { class: 'row link', href: hrefs.chapter(x.key) }, h('div', { class: 'row-main grow' }, h('strong', null, x.title)))))] : null), true);
  }
  draw();
  window.scrollTo(0, 0);
  return {};
}
