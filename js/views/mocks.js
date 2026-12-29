// Sujets blancs au format officiel : épreuve chronométrée, puis corrigé et auto-notation avec le barème.
import { h } from '../ui/dom.js';
import { blocks, correction, datedNote, emptyBox, flagButton, minutesLabel, notice, plural, printButton, tableNode, ueChips } from '../ui/components.js';
import { hrefs } from '../ui/router.js';
import { MISTAKES, memoBox } from '../ui/memo.js';
import { elapsedMs, gradeMock, markSteps, maxPoints, pauseDraft, resumeDraft, startDraft } from '../core/mock.js';
import { track } from '../core/journal.js';
import { frDay, pad, today } from '../core/dates.js';

const pts = (n) => String(n).replace('.', ',') + ' pt' + (n > 1 ? 's' : '');
const dossierPts = (d) => Math.round(100 * d.questions.reduce((a, q) => a + q.points, 0)) / 100;
const note20 = (n) => String(n).replace('.', ',') + ' / 20';
const calcText = (cat, ue) => (cat.calculator(ue) ? 'La calculatrice est autorisée.' : 'La calculatrice est interdite, comme le jour de l\'épreuve.');

export function mocksView(ctx, params) {
  const x = params.id ? ctx.cat.exams.find((e) => e.id === params.id) : null;
  return x ? exam(ctx, x) : list(ctx, params);
}

function list(ctx, params) {
  const { cat, state } = ctx;
  const ue = cat.hasUe(params.ue) ? params.ue : '';
  const exams = cat.examsFor(ue);
  ctx.render(h('div', null,
    h('h1', { class: 'page-title' }, 'Sujets blancs'),
    h('p', { class: 'muted' }, 'Fais-les en temps réel, sur papier et sans document. ' + (ue ? calcText(cat, ue) + ' ' : '') + 'Tu te notes ensuite avec le barème.'),
    ueChips(cat, ue, (val) => { location.hash = hrefs.mocks({ ue: val }); }),
    exams.length ? h('div', { class: 'card-list' }, exams.map((x) => {
      const done = state.mocks.filter((m) => m.id === x.id);
      const last = done[done.length - 1];
      const running = state.draft && state.draft.id === x.id;
      return h('a', { class: 'row link', href: hrefs.mocks({ id: x.id }) }, h('div', { class: 'row-main grow' },
        h('div', { class: 'flash-ue' }, cat.ueShort(x.ue) + ' · ' + minutesLabel(x.minutes)),
        h('strong', null, x.title),
        h('div', { class: 'muted small' }, x.dossiers.map((d) => d.title).join(' · ')),
        running ? h('div', { class: 'badge warn' }, 'en cours') : last ? h('div', { class: 'muted small' }, '✅ ' + note20(last.note) + ' le ' + frDay(last.date)) : null));
    })) : emptyBox('Pas encore de sujet blanc pour cette UE : entraîne-toi avec les cas pratiques.')));
  return {};
}

function exam(ctx, x) {
  const { cat, state, store } = ctx;
  let timer = null;
  const stop = () => { if (timer) { clearInterval(timer); timer = null; } };
  const mine = () => (state.draft && state.draft.id === x.id ? state.draft : null);
  const save = (draft) => { state.draft = draft; store.save(); };
  const top = () => h('a', { class: 'back', href: hrefs.mocks({ ue: x.ue }) }, '← Sujets blancs');

  function intro() {
    const other = state.draft && state.draft.id !== x.id ? cat.exams.find((e) => e.id === state.draft.id) : null;
    const past = state.mocks.filter((m) => m.id === x.id);
    ctx.render(h('div', null, top(),
      h('div', { class: 'flash-ue' }, cat.ueLabel(x.ue)),
      h('h1', null, x.title),
      h('p', null, minutesLabel(x.minutes) + ' · ' + plural(x.dossiers.length, 'dossier') + ' · ' + pts(maxPoints(x))),
      x.intro ? blocks(x.intro) : null, datedNote(x),
      h('ul', { class: 'syn-list exam-parts' }, x.dossiers.map((d) => h('li', null, d.title + ' (' + pts(dossierPts(d)) + ')'))),
      notice('📝 Dans les conditions de l\'examen', 'Prépare des feuilles et un stylo noir. ' + calcText(cat, x.ue) + ' Mets ton téléphone en mode avion. Le chronomètre continue même si tu quittes la page ; tu peux le mettre en pause.'),
      other ? notice('Un autre sujet est en cours', other.title + ' : démarrer celui-ci l\'effacera.', { tone: 'warn' }) : null,
      past.length ? h('p', { class: 'muted' }, 'Déjà fait : ' + past.map((m) => note20(m.note) + ' (' + frDay(m.date) + ')').join(', ')) : null,
      h('div', { class: 'print-only' }, subject(false)),
      h('p', { class: 'center' }, printButton('Imprimer le sujet'), ' ', h('button', { class: 'btn-text', type: 'button', onclick: () => { save(Object.assign(startDraft(x.id, Date.now()), { phase: 'grade', startedAt: null })); correct(); } }, 'Lire directement le corrigé')),
      h('div', { class: 'dock' }, h('button', { class: 'btn primary big block', type: 'button', onclick: () => { save(startDraft(x.id, Date.now())); run(); } }, 'Commencer l\'épreuve'))));
  }

  function run() {
    const clock = h('span', { class: 'timer' });
    const pause = h('button', { class: 'btn small', type: 'button' });
    const tick = () => {
      const left = x.minutes * 60000 - elapsedMs(mine(), Date.now());
      const abs = Math.abs(left);
      clock.textContent = (left < 0 ? '+' : '') + Math.floor(abs / 3600000) + ':' + pad(Math.floor(abs / 60000) % 60) + ':' + pad(Math.floor(abs / 1000) % 60);
      clock.classList.toggle('late', left < 0);
    };
    const paint = () => { pause.textContent = mine().startedAt ? '⏸ Pause' : '▶︎ Reprendre'; };
    pause.addEventListener('click', () => { save(mine().startedAt ? pauseDraft(mine(), Date.now()) : resumeDraft(mine(), Date.now())); paint(); tick(); });
    ctx.render(h('div', null,
      h('div', { class: 'exam-bar' }, h('span', null, '⏱ ', clock), pause),
      h('h1', { class: 'page-title' }, x.title),
      x.intro ? blocks(x.intro) : null, datedNote(x),
      subject(false),
      h('div', { class: 'dock' }, h('button', { class: 'btn primary big block', type: 'button', onclick: () => {
        if (!confirm('Terminer l\'épreuve et passer à la correction ?')) return;
        save(Object.assign(pauseDraft(mine(), Date.now()), { phase: 'grade' }));
        correct();
      } }, 'J\'ai terminé : corriger'))));
    paint(); tick(); stop();
    timer = setInterval(tick, 1000);
  }

  // Énoncé, avec ou sans la correction sous chaque question.
  function subject(graded, onMark) {
    return x.dossiers.map((d, i) => h('section', { class: 'dossier' },
      h('h2', null, 'Dossier ' + (i + 1) + ' : ' + d.title, h('span', { class: 'muted small' }, ' ' + pts(dossierPts(d)))),
      graded ? h('details', { class: 'add' }, h('summary', null, 'Relire l\'énoncé'), h('div', { class: 'case-text' }, body(d))) : h('div', { class: 'case-text' }, body(d)),
      d.questions.map((q, j) => h('div', { class: 'case-q' },
        h('div', { class: 'case-qt' }, h('strong', null, (i + 1) + '.' + (j + 1) + ' '), q.q, h('span', { class: 'muted' }, ' (' + pts(q.points) + ')')),
        graded ? [correction(q), marker(i + '.' + j, q.points, onMark)] : null))));
  }

  function body(d) { return [blocks(d.enonce), (d.tables || []).map(tableNode)]; }

  // Choix des points obtenus.
  function marker(key, points, onMark) {
    const row = h('div', { class: 'marker', role: 'radiogroup', 'aria-label': 'Points obtenus' });
    const steps = markSteps(points);
    const paint = () => [...row.children].forEach((b, i) => { const on = mine().marks[key] === steps[i]; b.classList.toggle('on', on); b.setAttribute('aria-checked', String(on)); });
    steps.forEach((v) => row.append(h('button', { type: 'button', role: 'radio', onclick: () => {
      save(Object.assign({}, mine(), { marks: Object.assign({}, mine().marks, { [key]: v }) }));
      paint(); onMark();
    } }, String(v).replace('.', ','))));
    paint();
    return row;
  }

  function correct() {
    stop();
    const d = mine();
    const used = Math.round(d.elapsed / 60000);
    const live = h('strong', null);
    const refresh = () => { const g = gradeMock(x, mine().marks); live.textContent = (g.graded ? 'Note : ' : 'Note provisoire : ') + note20(g.note); };
    ctx.render(h('div', null, top(),
      h('h1', { class: 'page-title' }, 'Corrigé : ' + x.title),
      h('p', { class: 'muted' }, (used ? 'Temps utilisé : ' + minutesLabel(used) + '. ' : '') + 'Compare avec ta copie et choisis les points obtenus. Sois exigeant : un résultat sans justification ne vaut pas la totalité.'),
      subject(true, refresh),
      x.conseil ? h('div', { class: 'info' }, h('strong', null, '💡 Conseils du correcteur'), blocks(x.conseil)) : null,
      memoBox(ctx, x.id, MISTAKES),
      h('div', { class: 'card-tools' }, flagButton(ctx, x.id), h('button', { class: 'btn-text', type: 'button', onclick: () => { if (confirm('Abandonner cette correction sans enregistrer de note ?')) { save(null); intro(); } } }, 'Abandonner')),
      h('div', { class: 'dock' }, h('div', { class: 'center' }, live), h('button', { class: 'btn primary big block', type: 'button', onclick: finish }, 'Enregistrer ma note'))));
    refresh();
  }

  function finish() {
    const g = gradeMock(x, mine().marks);
    if (!g.graded && !confirm('Des questions ne sont pas notées : elles compteront zéro. Enregistrer quand même ?')) return;
    state.mocks.push({ id: x.id, ue: Number(x.ue), title: x.title, date: today(ctx.now()), note: g.note, minutes: Math.round(mine().elapsed / 60000), dossiers: g.dossiers.map((d) => [d.title, d.got, d.max]) });
    track(state, ctx.now(), { mocks: 1 });
    save(null);
    const chapters = [...new Set(g.lost.map((r) => r.q.ch).filter(Boolean))].map((id) => cat.chapter(x.ue, id)).filter(Boolean);
    ctx.render(h('div', null,
      h('div', { class: 'center end' }, h('div', { class: 'big-emoji' }, g.note >= 14 ? '🏆' : g.note >= 10 ? '✅' : '💪'), h('h1', null, note20(g.note)),
        h('p', { class: 'muted' }, g.note >= 10 ? 'Au-dessus de la moyenne : consolide les questions manquées.' : g.note >= 6 ? 'La moyenne est à portée : reprends les chapitres ci-dessous.' : 'Sous la note éliminatoire de 6 : reprends le cours avant de refaire un sujet.')),
      h('div', { class: 'card-list' }, g.dossiers.map((d) => h('div', { class: 'row' }, h('div', { class: 'row-main grow' }, h('strong', null, d.title)), h('div', { class: 'ue-pct' }, String(d.got).replace('.', ',') + '/' + String(d.max).replace('.', ','))))),
      chapters.length ? [h('h2', null, 'À retravailler'), h('div', { class: 'card-list' }, chapters.map((c) => h('a', { class: 'row link', href: hrefs.chapter(c.key) }, h('div', { class: 'row-main grow' }, h('strong', null, c.title)))))] : null,
      memoBox(ctx, x.id, MISTAKES),
      h('div', { class: 'stack' }, h('a', { class: 'btn primary big block', href: hrefs.home() }, 'Ma séance du jour'), h('a', { class: 'btn block', href: hrefs.stats() }, 'Mon suivi'))));
  }

  const d = mine();
  if (!d) intro(); else if (d.phase === 'grade') correct(); else run();
  return { dispose: stop };
}
