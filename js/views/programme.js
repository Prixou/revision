// Programme officiel : page d'une UE (préparation, points faibles, chapitres) et page d'un chapitre (cours, entraînement).
import { h } from '../ui/dom.js';
import { blocks, datedNote, emptyBox, minutesLabel, offProgramme, paragraphs, plural, printButton, progressBar, ueChips } from '../ui/components.js';
import { meter } from '../ui/charts.js';
import { hrefs } from '../ui/router.js';
import { daysBetween, frDay, today, frSlot } from '../core/dates.js';
import { cardStats, mastery, qcmStats, readiness } from '../core/mastery.js';
import { SESSION_MIN, sessionsFor } from '../core/plan.js';
import { track } from '../core/journal.js';
import { memosFor } from '../core/memos.js';
import { lessonSpeech } from '../core/speech.js';
import { memoBox } from '../ui/memo.js';
import { offlineAudio } from '../ui/recordings.js';
import { speechPlayer } from '../ui/speech.js';
import { ueWeakPoints } from '../core/session.js';

const STATUS = { none: ['○', 'à étudier'], started: ['◐', 'en cours'], done: ['●', 'étudié'] };

function statusOf(state, key) {
  const st = state.chapters[key];
  return !st ? 'none' : st.done ? 'done' : 'started';
}

// ---------- Page d'une UE ----------

export function programmeView(ctx, params) {
  const { cat, state } = ctx;
  const study = ctx.study();
  const firstItem = study.plan.days.length ? study.plan.days[0].items.find((i) => i.ue) : null;
  const ue = cat.hasUe(params.ue) ? params.ue : (firstItem ? firstItem.ue : cat.ueKeys[0]);
  const chapters = cat.chaptersFor(ue);
  const parts = (cat.programme[ue] || {}).parts || [];
  const exam = study.exams.find((e) => e.ue === ue);
  const ep = cat.epreuves[ue] || {};
  const r = readiness({ cards: cat.cardsFor(ue), qcm: cat.qcmFor(ue), cases: cat.casesFor(ue), gens: cat.gensFor(ue) }, state, ue, study.today);
  const days = exam ? daysBetween(study.today, exam.date) : null;
  const pct = (x) => Math.round(100 * x) + ' %';

  ctx.render(h('div', null,
    ueChips(cat, ue, (val) => { location.hash = hrefs.programme(val); }, false),
    h('h1', { class: 'page-title' }, cat.ues[ue]),
    exam ? h('a', { class: 'notice link', href: hrefs.exams(ue) },
      h('strong', null, '🎓 ' + frDay(exam.date) + (exam.start ? ', ' + frSlot(exam) : '')),
      h('div', null, [days >= 0 ? 'J-' + days : 'Épreuve passée', ep.duree, 'format et conseils'].filter(Boolean).join(' · '))) : null,
    meter('Préparation', r.score, { sub: 'Mémoire ' + pct(r.memory) + ' · QCM ' + pct(r.qcm) + ' · Entraînement ' + pct(r.practice) }),
    weakBlock(ctx, study, ue),
    h('div', { class: 'duo' },
      h('a', { class: 'btn', href: hrefs.review({ ue }) }, '🗂️ Cartes'),
      h('a', { class: 'btn', href: hrefs.train(ue) }, '🏋️ S\'entraîner')),
    h('div', { class: 'duo' },
      h('a', { class: 'btn', href: hrefs.synth(ue) }, '🗺️ Synthèses'),
      h('a', { class: 'btn', href: hrefs.formulas(ue) }, '🧩 Formulaire')),
    offlineAudio(chapters.map((c) => cat.recordingFor(c.lesson)).filter(Boolean), cat.recordings),
    h('h2', null, 'Chapitres'),
    chapters.length ? null : emptyBox('Le découpage de cette UE arrive bientôt.'),
    parts.concat({ id: null, title: '' }).map((p) => {
      const list = chapters.filter((c) => (p.id == null ? !parts.some((x) => x.id === c.part) : c.part === p.id));
      if (!list.length) return null;
      return h('section', null,
        p.title ? h('h3', { class: 'part-title' }, p.title, p.hours ? h('span', { class: 'muted' }, ' · ' + p.hours + ' h au programme') : null) : null,
        h('div', { class: 'card-list' }, list.map((c) => chapterRow(ctx, c, study.today))));
    })));
  return {};
}

function chapterRow(ctx, c, day) {
  const { cat, state } = ctx;
  const st = statusOf(state, c.key);
  const m = mastery({ cards: cat.cardsFor(c.ue, '', [], c.id), qcm: cat.qcmFor(c.ue, c.id) }, state, day);
  const n = c.count;
  return h('a', { class: 'row link', href: hrefs.chapter(c.key) },
    h('div', { class: 'row-main grow' },
      h('div', null, h('span', { class: 'status ' + st, title: STATUS[st][1] }, STATUS[st][0]), h('strong', null, c.title), h('span', { class: 'sr' }, ' (' + STATUS[st][1] + ')')),
      h('div', { class: 'muted small' }, [n.notes && plural(n.notes, 'fiche'), n.cards && plural(n.cards, 'carte'), n.qcm && n.qcm + ' QCM', n.gens && plural(n.gens, 'exercice')].filter(Boolean).join(' · ')),
      progressBar(100 * m, 'Maîtrise ' + Math.round(100 * m) + ' %')));
}

function weakBlock(ctx, study, ue) {
  const w = ueWeakPoints(ctx.cat, ctx.state, ctx.store.settings, ue, study.today);
  const memos = memosFor(ctx.cat, ctx.state, ue).length;
  const links = [
    w.cards && [hrefs.review({ mode: 'hard', ue }), '🔥 ' + plural(w.cards, 'carte difficile', 'cartes difficiles')],
    w.qcm && [hrefs.quiz({ mode: 'errors', ue }), '❌ ' + w.qcm + ' QCM à reprendre'],
    w.gens && [hrefs.exercises({ ue }), '🧮 ' + plural(w.gens, 'exercice') + ' à refaire'],
    w.chapter && [hrefs.chapter(w.chapter.key), '📖 ' + w.chapter.title],
    memos && [hrefs.memos(ue), '✍️ ' + plural(memos, 'note') + ' à relire'],
    study.left <= 14 && w.seen && [hrefs.review({ mode: 'final', ue }), '🧠 Cartes les plus fragiles pour le jour J'],
  ].filter(Boolean);
  if (!links.length) return null;
  return h('div', { class: 'weak' }, h('strong', null, '🎯 À travailler en priorité'),
    h('div', null, links.map(([href, label]) => h('a', { class: 'chip-link', href }, label))));
}

// ---------- Page d'un chapitre ----------

export function chapterView(ctx, params) {
  const { cat, state, store } = ctx;
  const c = cat.chapterByKey(params.k || '');
  if (!c) { location.replace(hrefs.programme()); return {}; }
  const total = sessionsFor(c.load);

  const notes = cat.notesFor(c.ue, c.id);
  const synth = cat.synthFor(c.ue, c.id);
  const terms = cat.glossaryFor(c.ue, c.id);
  const cards = cat.cardsFor(c.ue, '', [], c.id);
  const qcm = cat.qcmFor(c.ue, c.id);
  const gens = cat.gensFor(c.ue, c.id);
  const cases = cat.casesFor(c.ue, c.id);
  const all = cat.chaptersFor(c.ue);
  const next = all[all.indexOf(c) + 1];

  function markSession() {
    const st = Object.assign({ s: 0 }, state.chapters[c.key]);
    st.s++;
    st.date = today(ctx.now());
    st.done = st.done || st.s >= total;
    state.chapters[c.key] = st;
    track(state, ctx.now(), { chapters: 1 });
    store.save();
    ctx.reroute();
  }
  function reopen() {
    delete state.chapters[c.key];
    store.save();
    ctx.reroute();
  }

  const st = state.chapters[c.key];
  const done = !!(st && st.done);
  const day = today(ctx.now());
  const cs = cardStats(cards, state.progress, day), qs = qcmStats(qcm, state.qcm);
  const lesson = c.lesson ? lessonSection(ctx, c, next) : null;

  ctx.render(h('div', { class: 'chapter' },
    h('a', { class: 'back', href: hrefs.programme(c.ue) }, '← ' + cat.ueShort(c.ue)),
    h('h1', null, c.title),
    h('p', { class: 'muted small' }, [done ? '● Chapitre étudié' : st ? '◐ Séance ' + (st.s + 1) + ' sur ' + total : '○ À étudier', 'environ ' + minutesLabel(Math.max(SESSION_MIN, c.load))].join(' · ')),
    officialBlock(c),
    lesson ? lesson.node : null,
    synth.length ? h('section', null, h('h2', null, 'Tableaux et synthèses'),
      h('div', { class: 'card-list' }, synth.map((x) => h('a', { class: 'row link', href: hrefs.synth(x.ue, x.id) }, h('div', { class: 'row-main' }, h('strong', null, x.title), x.summary ? h('div', { class: 'muted clamp' }, x.summary) : null))))) : null,
    notes.length ? h('section', null, h('h2', null, c.lesson ? 'Fiches détaillées' : 'Le cours, point par point'),
      notes.map((n) => h('details', { class: 'note', open: !c.lesson && notes.length <= 6 },
        h('summary', null, n.q, offProgramme(n)),
        h('div', { class: 'note-body' }, paragraphs(n.a)), datedNote(n)))) : null,
    terms.length ? h('details', { class: 'add' }, h('summary', null, '🔤 Vocabulaire du chapitre (' + terms.length + ')'),
      h('dl', { class: 'terms' }, terms.map((t) => [h('dt', null, t.term), h('dd', null, t.def)]))) : null,
    h('h2', null, 'S\'entraîner sur ce chapitre'),
    h('div', { class: 'card-list' },
      cards.length ? practiceRow(hrefs.review({ ue: c.ue, ch: c.id, mode: 'chapter' }), '🗂️', 'Flashcards', cs.seen + '/' + cs.total + ' vues · ' + cs.strong + ' solides') : null,
      qcm.length ? practiceRow(hrefs.quiz({ ue: c.ue, ch: c.id }), '✅', 'QCM', qs.known + '/' + qs.total + ' acquis') : null,
      gens.map((g) => practiceRow(hrefs.exercises({ id: g.id }), '🧮', g.title, genStatus(state.gen[g.id]))),
      cases.map((x) => practiceRow(hrefs.cases({ id: x.id }), '📚', x.title, (state.cases[x.id] ? (state.cases[x.id].ok ? 'réussi' : 'à retravailler') : 'cas pratique') + (x.minutes ? ' · ' + x.minutes + ' min' : '')))),
    memoBox(ctx, c.key),
    done && next ? h('p', null, h('a', { class: 'btn block', href: hrefs.chapter(next.key) }, 'Chapitre suivant : ' + next.title)) : null,
    done ? h('p', { class: 'center' }, h('button', { class: 'btn-text', type: 'button', onclick: reopen }, 'Remettre ce chapitre « à étudier »')) : null,
    done ? null : h('div', { class: 'dock' }, h('button', { class: 'btn primary big block', type: 'button', onclick: markSession },
      total > 1 && (!st || st.s + 1 < total) ? 'Séance faite (' + ((st ? st.s : 0) + 1) + '/' + total + ')' : 'J\'ai étudié ce chapitre'))));
  return { dispose: lesson ? lesson.stop : null };
}

function genStatus(r) {
  if (!r) return 'exercice chiffré';
  return (r.run >= 2 ? 'maîtrisé' : 'à refaire') + ' · ' + r.ok + '/' + r.n + ' réussis';
}

function practiceRow(href, icon, title, sub) {
  return h('a', { class: 'row link', href }, h('span', { class: 'row-ico', 'aria-hidden': 'true' }, icon), h('div', { class: 'row-main grow' }, h('strong', null, title), h('div', { class: 'muted small' }, sub)));
}

// Ce que demande le programme officiel, et surtout ce qui n'est pas exigible.
function officialBlock(c) {
  if (!(c.comp && c.comp.length) && !(c.limits && c.limits.length)) return null;
  return h('details', { class: 'add official' },
    h('summary', null, '📜 Ce que demande le programme officiel'),
    c.comp && c.comp.length ? [h('strong', null, 'Tu dois savoir'), h('ul', { class: 'syn-list' }, c.comp.map((x) => h('li', null, x)))] : null,
    c.notions && c.notions.length ? [h('strong', null, 'Notions à connaître'), h('ul', { class: 'syn-list' }, c.notions.map((x) => h('li', null, x)))] : null,
    c.limits && c.limits.length ? [h('strong', null, 'Non exigible à l\'examen'), h('ul', { class: 'syn-list limits' }, c.limits.map((x) => h('li', null, x)))] : null);
}

// Cours rédigé et son lecteur : le passage lu est mis en évidence.
function lessonSection({ cat, store }, c, next) {
  const l = c.lesson;
  const body = blocks(l.blocks);
  const box = (tone, title, list) => (list && list.length ? h('div', { class: 'callout ' + tone }, h('strong', null, title), blocks([{ ul: list }])) : null);
  const spots = Object.assign({}, body.map((b) => (Array.isArray(b) ? b[0] : b)), {
    retenir: box('keep', '📌 À retenir', l.retenir),
    pieges: box('warn', '⚠️ Erreurs fréquentes', l.pieges),
  });
  let shown = null;
  const onPart = (at) => {
    const spot = at == null ? null : spots[at];
    if (spot === shown) return;
    if (shown) shown.classList.remove('reading');
    if (spot) { spot.classList.add('reading'); spot.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
    shown = spot;
  };
  const player = speechPlayer({
    store, parts: lessonSpeech(l), track: cat.recordingFor(l), title: c.title + ' · ' + cat.ueShort(c.ue), onPart,
    next: next && next.lesson ? { title: next.title, track: cat.recordingFor(next.lesson), open: () => { location.hash = hrefs.chapter(next.key); } } : null,
  });
  return {
    node: h('article', { class: 'lesson' }, datedNote(l), player ? player.node : null, body, spots.retenir, spots.pieges,
      h('p', { class: 'center' }, printButton('Imprimer le cours'))),
    stop: player ? player.stop : null,
  };
}
