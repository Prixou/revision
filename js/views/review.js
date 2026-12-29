// Session de flashcards : révélation, notation à quatre niveaux (boutons, clavier, balayage), annulation.
import { h, vibrate } from '../ui/dom.js';
import { chipRow, ueChips, datedNote, clozeNodes, flagButton, paragraphs, progressBar } from '../ui/components.js';
import { hrefs } from '../ui/router.js';
import { interleave, isHard, nextProgress, previewDays, weakestForExam } from '../core/srs.js';
import { queueFor, visibleCards } from '../core/session.js';
import { track } from '../core/journal.js';
import { kindOf } from '../core/catalog.js';
import { shuffle } from '../core/random.js';
import { AGAIN_OFFSET, ANSWER_CAP_S, KINDS, KIND_BADGE, SESSION_SIZE, SWIPE_MIN } from '../config.js';

const MODES = {
  '': { title: null, empty: 'Tout est à jour ici. Reviens demain, ou choisis une autre UE.' },
  due: { title: '🔁 Révisions du jour', empty: 'Aucune révision en attente 🎉' },
  new: { title: '🌱 Nouvelles cartes', empty: 'Les nouvelles cartes du jour sont faites. Reviens demain, ou change le rythme dans les réglages.' },
  hard: { title: '🔥 Cartes difficiles', empty: 'Aucune carte difficile pour le moment : elles apparaîtront ici si tu les rates plusieurs fois.' },
  final: { title: '🧠 Cartes les plus fragiles pour le jour J', empty: 'Commence par découvrir des cartes : les plus fragiles apparaîtront ici.' },
  chapter: { title: null, empty: 'Pas encore de carte pour ce chapitre.' },
};
const GRADE_BUTTONS = [
  { g: 'again', label: 'À revoir', key: '1' }, { g: 'hard', label: 'Difficile', key: '2' },
  { g: 'good', label: 'Bien', key: '3' }, { g: 'easy', label: 'Facile', key: '4' },
];

const delay = (d) => (d === 0 ? 'tout de suite' : d < 31 ? d + ' j' : d < 365 ? Math.round(d / 30.4) + ' mois' : Math.round(d / 365 * 10) / 10 + ' an');

// Cartes de la session, selon le mode.
function pick(ctx, study, mode, ue, ch, cards) {
  const { state } = ctx;
  if (mode === 'hard') return shuffle(cards.filter((c) => isHard(state.progress[c.id])));
  if (mode === 'final') {
    const exam = study.exams.find((e) => e.ue === ue) || study.plan.exams[0];
    return shuffle(weakestForExam(cards, state.progress, exam ? exam.date : study.today).slice(0, SESSION_SIZE));
  }
  if (mode === 'chapter') { // tout le chapitre : révisions dues, puis jamais vues, puis le reste
    const p = state.progress;
    const order = (c) => (!p[c.id] ? 1 : p[c.id].due <= study.today ? 0 : 2);
    return cards.map((c, i) => ({ c, k: order(c), i })).sort((a, b) => a.k - b.k || a.i - b.i).map((x) => x.c);
  }
  const q = queueFor(study, state, cards);
  // Les plus fragiles d'abord, mais mélangées à l'intérieur de la session pour ne pas enchaîner un même thème.
  const reviews = shuffle(q.reviews.slice(0, SESSION_SIZE)).concat(q.reviews.slice(SESSION_SIZE));
  if (mode === 'due') return reviews;
  if (mode === 'new') return q.fresh;
  return interleave(reviews, q.fresh);
}

export function reviewView(ctx, params) {
  const { cat, state, store } = ctx;
  const ue = cat.hasUe(params.ue) ? params.ue : '';
  const kind = params.kind || '';
  const mode = MODES[params.mode] ? params.mode || '' : '';
  const ch = params.ch || '';
  const study = ctx.study();
  const srs = { retention: study.retention };
  const chapter = ch ? cat.chapter(ue, ch) : null;

  const pool = visibleCards(cat, state, store.settings, { ue, kind, ch });
  const due = pick(ctx, study, mode, ue, ch, pool);

  const go = (u, k) => { location.hash = hrefs.review({ mode, ue: u, kind: k }); };
  const kindOpts = KINDS.filter((k) => !k.key || cat.cardsFor(ue, k.key, state.custom).length);
  const head = chapter
    ? h('a', { class: 'back', href: hrefs.chapter(chapter.key) }, '← ' + chapter.title)
    : h('div', null,
        MODES[mode].title ? h('h1', { class: 'page-title' }, MODES[mode].title) : null,
        ueChips(cat, ue, (val) => go(val, kind)),
        kindOpts.length > 2 ? chipRow(kindOpts, kind, (val) => go(ue, val)) : null);
  const again = hrefs.review({ mode, ue, ch, kind });

  if (!due.length) {
    ctx.render(h('div', null, head,
      h('div', { class: 'card-empty' }, MODES[mode].empty),
      h('div', { class: 'stack' },
        chapter || mode ? null : h('a', { class: 'btn block', href: hrefs.programme(ue) }, 'Étudier un chapitre'),
        h('a', { class: 'btn block', href: hrefs.home() }, 'Retour à ma séance'))));
    return {};
  }

  const s = {
    queue: due.slice(0, SESSION_SIZE), shown: false, showNote: false, since: Date.now(),
    done: 0, total: Math.min(due.length, SESSION_SIZE), first: 0, failed: new Set(), undo: null,
  };

  function reveal() { s.shown = true; draw(); }

  function answer(g) {
    if (!s.shown || !s.queue.length) return;
    const card = s.queue[0];
    const prev = state.progress[card.id];
    const sec = Math.min(ANSWER_CAP_S, Math.round((Date.now() - s.since) / 1000));
    s.undo = { card, prev, queue: s.queue.slice(), done: s.done, first: s.first, failed: new Set(s.failed), days: JSON.stringify(state.days), log: JSON.stringify(state.log) };
    state.progress[card.id] = nextProgress(prev, g, ctx.now(), Object.assign({ fuzz: Math.random() * 2 - 1 }, srs));
    track(state, ctx.now(), { cards: 1, fresh: prev ? 0 : 1, ok: g === 'good' || g === 'easy' ? 1 : 0, sec });
    store.save();
    vibrate(g === 'again' ? 25 : 10);
    s.queue.shift();
    if (g === 'again') {
      s.failed.add(card.id);
      s.queue.splice(Math.min(AGAIN_OFFSET, s.queue.length), 0, card); // la carte ratée revient bientôt
    } else {
      s.done++;
      if (!s.failed.has(card.id)) s.first++;
    }
    advance();
  }

  function advance() { s.shown = false; s.showNote = false; s.since = Date.now(); draw(); }

  function undo() {
    const u = s.undo;
    if (!u) return;
    if (u.prev) state.progress[u.card.id] = u.prev; else delete state.progress[u.card.id];
    state.days = JSON.parse(u.days);
    state.log = JSON.parse(u.log);
    store.save();
    Object.assign(s, { queue: u.queue, done: u.done, first: u.first, failed: u.failed, undo: null });
    advance();
  }

  function hide(card) {
    if (!confirm('Ne plus me proposer cette carte ? (tu pourras la réactiver dans « Mes cartes »)')) return;
    state.hidden[card.id] = true;
    store.save();
    s.queue.shift();
    s.total = Math.max(1, s.total - 1);
    s.undo = null;
    advance();
  }

  // Balayage sur la carte (réponse visible) : droite = su, gauche = à revoir
  function attachSwipe(el) {
    let x0 = 0, y0 = 0, tracking = false;
    const reset = () => { el.style.transform = ''; el.classList.remove('swipe-good', 'swipe-bad'); };
    el.addEventListener('touchstart', (e) => {
      if (!s.shown || e.touches.length !== 1) return;
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; tracking = true;
    }, { passive: true });
    el.addEventListener('touchmove', (e) => {
      if (!tracking) return;
      const dx = e.touches[0].clientX - x0, dy = e.touches[0].clientY - y0;
      if (Math.abs(dy) > Math.abs(dx)) return; // défilement vertical
      el.style.transform = 'translateX(' + Math.max(-120, Math.min(120, dx)) + 'px) rotate(' + dx / 30 + 'deg)';
      el.classList.toggle('swipe-good', dx > SWIPE_MIN);
      el.classList.toggle('swipe-bad', dx < -SWIPE_MIN);
    }, { passive: true });
    el.addEventListener('touchend', (e) => {
      if (!tracking) return;
      tracking = false;
      const t = e.changedTouches[0];
      const dx = t.clientX - x0, dy = t.clientY - y0;
      if (Math.abs(dx) > SWIPE_MIN && Math.abs(dx) > Math.abs(dy) * 1.5) answer(dx > 0 ? 'good' : 'again');
      else reset();
    });
    el.addEventListener('touchcancel', () => { tracking = false; reset(); });
  }

  function draw() {
    if (!s.queue.length) { drawEnd(); return; }
    const card = s.queue[0];
    const note = card.n ? cat.note(card.n) : null;
    const badge = KIND_BADGE[kindOf(card)];
    const theme = card.ch ? cat.chapter(card.ue, card.ch) : null;

    const body = card.cloze
      ? [h('div', { class: 'flash-q' }, clozeNodes(card.t, s.shown)),
         s.shown ? datedNote(card) : h('div', { class: 'flash-hint' }, 'Touche la carte pour compléter les trous')]
      : [h('div', { class: 'flash-q' }, card.q),
         s.shown ? h('div', { class: 'flash-a' }, card.a, datedNote(card)) : h('div', { class: 'flash-hint' }, 'Réponds dans ta tête, puis touche la carte')];

    const face = h('div', {
      class: 'flash' + (s.shown ? ' open' : ''), role: 'button', tabindex: '0',
      'aria-label': s.shown ? 'Réponse affichée' : 'Toucher pour voir la réponse',
      onclick: () => { if (!s.shown) reveal(); },
    },
      h('div', { class: 'flash-ue' }, cat.ueShort(card.ue) + (theme ? ' · ' + theme.title : '') + (badge ? ' · ' + badge : ''), state.progress[card.id] ? null : h('span', { class: 'badge new' }, 'nouvelle')),
      body,
      s.shown && note ? h('div', { class: 'note-box' },
        h('button', { class: 'btn small', type: 'button', onclick: (e) => { e.stopPropagation(); s.showNote = !s.showNote; draw(); } },
          s.showNote ? 'Masquer la fiche de cours' : '📖 Fiche de cours'),
        s.showNote ? h('div', { class: 'note-text' }, h('strong', null, note.q), paragraphs(note.a), datedNote(note)) : null) : null);
    attachSwipe(face);

    const days = s.shown ? previewDays(state.progress[card.id], ctx.now(), srs) : null;
    const dock = s.shown
      ? h('div', { class: 'dock grades' }, GRADE_BUTTONS.map((b) =>
          h('button', { class: 'btn ' + b.g, onclick: () => answer(b.g) }, h('span', null, b.label, h('kbd', null, b.key)), h('small', null, delay(days[b.g])))))
      : h('div', { class: 'dock' },
          h('button', { class: 'btn primary big block', onclick: reveal }, 'Afficher la réponse', h('kbd', null, 'Espace')));

    ctx.render(h('div', null, s.done || s.undo ? null : head,
      h('div', { class: 'progress-line' }, progressBar(100 * s.done / s.total), h('span', { class: 'muted' }, s.done + '/' + s.total),
        s.undo ? h('button', { class: 'btn-text', type: 'button', onclick: undo, 'aria-label': 'Annuler la dernière réponse' }, '↩︎ Annuler') : null),
      face,
      s.shown ? h('div', { class: 'card-tools' }, flagButton(ctx, card.id), h('button', { class: 'btn-text', type: 'button', onclick: () => hide(card) }, '🙈 Masquer')) : null,
      dock), true);
  }

  function drawEnd() {
    ctx.render(h('div', { class: 'center end' },
      h('div', { class: 'big-emoji' }, s.first === s.total ? '🎯' : '✅'),
      h('h1', null, 'Session terminée'),
      h('p', null, s.first + ' cartes sues du premier coup sur ' + s.total + '.'),
      h('div', { class: 'stack' },
        due.length > SESSION_SIZE || mode === '' ? h('a', { class: 'btn primary big block', href: again, onclick: () => setTimeout(ctx.reroute, 0) }, 'Continuer') : null,
        chapter ? h('a', { class: 'btn block', href: hrefs.quiz({ ue, ch }) }, 'QCM du chapitre') : null,
        h('a', { class: 'btn block', href: hrefs.home() }, 'Ma séance du jour'))));
  }

  draw();
  return {
    keydown(e) {
      if (!s.queue.length) return;
      if (e.key === 'z' || e.key === 'Backspace') { undo(); return; }
      if (!s.shown && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); reveal(); return; }
      const b = s.shown && GRADE_BUTTONS.find((x) => x.key === e.key);
      if (b) answer(b.g);
    },
  };
}
