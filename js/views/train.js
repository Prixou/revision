// S'entraîner : QCM, exercices chiffrés, cas pratiques, sujets blancs.
import { h } from '../ui/dom.js';
import { hubTile, ueChips } from '../ui/components.js';
import { hrefs } from '../ui/router.js';
import { isWeak } from '../core/quiz.js';
import { frDay } from '../core/dates.js';

export function trainView(ctx, params) {
  const { cat, state } = ctx;
  const ue = cat.hasUe(params.ue) ? params.ue : '';
  const errors = cat.qcmFor(ue).filter((q) => isWeak(state.qcm[q.id])).length;
  const mocks = state.mocks.filter((m) => !ue || String(m.ue) === ue).slice(-5).reverse();
  const draft = state.draft && cat.exams.find((x) => x.id === state.draft.id);

  ctx.render(h('div', null,
    h('h1', { class: 'page-title' }, 'S\'entraîner'),
    ueChips(cat, ue, (val) => { location.hash = hrefs.train(val); }),
    draft ? h('a', { class: 'notice warn link', href: hrefs.mocks({ id: draft.id }) }, h('strong', null, '⏱️ Sujet blanc en cours'), h('div', null, draft.title)) : null,
    h('div', { class: 'hub' },
      hubTile(hrefs.mocks({ ue }), '⏱️', 'Sujets blancs', cat.examsFor(ue).length, 'Format officiel, chronomètre, barème et corrigé'),
      hubTile(hrefs.cases({ ue }), '📚', 'Cas pratiques', cat.casesFor(ue).length, 'Un dossier à la fois, correction question par question'),
      hubTile(hrefs.exercises({ ue }), '🧮', 'Exercices chiffrés', cat.gensFor(ue).length, 'Énoncés illimités, corrigés pas à pas'),
      hubTile(hrefs.quiz({ ue }), '✅', 'QCM rapide', cat.qcmFor(ue).length, 'Dix questions, correction immédiate'),
      hubTile(hrefs.quiz({ mode: 'exam', ue }), '⏲️', 'QCM chronométré', null, 'Vingt questions en trente minutes'),
      hubTile(hrefs.quiz({ mode: 'errors', ue }), '🎯', 'Mes erreurs', errors || null, 'Les QCM ratés la dernière fois')),
    mocks.length ? [h('h2', null, 'Mes derniers sujets blancs'),
      h('div', { class: 'card-list' }, mocks.map((m) => h('div', { class: 'row' },
        h('div', { class: 'row-main' }, h('strong', null, m.title || 'UE ' + m.ue), h('div', { class: 'muted small' }, 'UE ' + m.ue + ' · ' + frDay(m.date))),
        h('div', { class: 'ue-pct' }, String(m.note).replace('.', ',') + ' / 20'))))] : null));
  return {};
}
