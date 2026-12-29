// Accueil : la séance du jour, dans l'ordre où la faire, puis où j'en suis par UE.
import { h } from '../ui/dom.js';
import { emptyBox, minutesLabel, notice, plural, tile } from '../ui/components.js';
import { meter } from '../ui/charts.js';
import { hrefs } from '../ui/router.js';
import { itemInfo } from '../ui/items.js';
import { registrationNotice, suggestGen, todayTasks } from '../core/session.js';
import { streak } from '../core/srs.js';
import { sumDays } from '../core/journal.js';
import { daysBetween, frDay } from '../core/dates.js';
import { readiness } from '../core/mastery.js';
import { PHASES } from '../core/plan.js';
import { BACKUP_DAYS } from '../config.js';

export function homeView(ctx) {
  const { cat, state, store } = ctx;
  const study = ctx.study();
  const { tasks, rest } = todayTasks(cat, store, study);
  const { settings } = store;

  ctx.render(h('div', null,
    banner(cat, study),
    notices(ctx, study),
    h('h1', { class: 'page-title' }, 'Ma séance du jour'),
    session(ctx, study, tasks, rest),
    h('div', { class: 'tiles' },
      tile(streak(state.log, study.now, settings.rest), 'jours d\'affilée', hrefs.stats()),
      tile(Math.round(sumDays(state, study.now, 7, 'cards')), 'cartes en 7 jours', hrefs.stats())),
    h('h2', null, 'Où j\'en suis'),
    h('p', { class: 'muted small' }, 'Indice de préparation : mémoire des cartes, QCM et entraînement. Ce n\'est pas une note prédite.'),
    h('div', { class: 'ue-list' }, study.ues.map((ue) => {
      const r = readiness({ cards: cat.cardsFor(ue), qcm: cat.qcmFor(ue), cases: cat.casesFor(ue), gens: cat.gensFor(ue) }, state, ue, study.today);
      const exam = study.exams.find((e) => e.ue === ue);
      const days = exam ? daysBetween(study.today, exam.date) : null;
      return meter('UE ' + ue + ' · ' + cat.ues[ue], r.score, {
        href: hrefs.programme(ue),
        sub: plural(r.cards.seen, 'carte vue', 'cartes vues') + ' sur ' + r.cards.total + (days != null && days >= 0 ? ' · J-' + days : ''),
      });
    })),
    info(cat)));
}

function banner(cat, study) {
  const next = study.plan.exams[0];
  const phase = PHASES[study.plan.phase];
  if (!next) return notice('🎓 ' + phase.label, phase.tip, { href: hrefs.stats() });
  const days = daysBetween(study.today, next.date);
  return h('a', { class: 'banner', href: hrefs.plan() },
    h('div', { class: 'banner-days' }, days === 0 ? 'Jour J' : 'J-' + days),
    h('div', { class: 'banner-text' },
      h('strong', null, phase.label),
      h('div', null, 'Première épreuve : UE ' + next.ue + ', ' + frDay(next.date) + (next.start ? ' à ' + next.start.replace(':', ' h ') : '')),
      h('div', { class: 'banner-tip' }, phase.tip)));
}

function notices(ctx, study) {
  const { cat, state, store } = ctx;
  const out = [];
  if (store.failed) out.push(notice('⚠️ Ta progression n\'est pas enregistrée', 'Le stockage du navigateur est plein ou bloqué (navigation privée ?). Exporte une sauvegarde depuis les réglages.', { href: hrefs.settings(), tone: 'bad' }));
  const reg = registrationNotice(cat, study.today);
  if (reg && !state.settings.registered) {
    out.push(h('div', { class: 'notice warn' },
      h('strong', null, reg.open
        ? '📝 Inscriptions ouvertes : ' + (reg.days === 0 ? 'dernier jour !' : 'plus que ' + plural(reg.days, 'jour'))
        : '📝 Inscriptions au DCG dans ' + plural(reg.days, 'jour')),
      h('div', null, reg.text),
      h('button', { class: 'btn small', type: 'button', onclick: () => { store.setSettings({ registered: true }); ctx.reroute(); } }, 'C\'est fait')));
  }
  const answers = Object.keys(state.progress).length;
  const last = state.backupAt;
  if (answers >= 50 && (!last || daysBetween(last, study.today) >= BACKUP_DAYS)) {
    out.push(notice('💾 Pense à sauvegarder ta progression', last ? 'Dernière sauvegarde : ' + frDay(last) + '.' : 'Elle n\'existe que sur cet appareil pour le moment.', { href: hrefs.settings() }));
  }
  return out;
}

// Libellés et liens des tâches quotidiennes (celles du plan sont décrites dans ui/items.js).
function describe(ctx, study, t) {
  switch (t.id) {
    case 'review': return { icon: '🔁', title: 'Révisions', sub: t.left ? plural(t.left, 'carte à revoir', 'cartes à revoir') : plural(t.done, 'carte revue', 'cartes revues'), href: hrefs.review({ mode: 'due' }) };
    case 'new': return { icon: '🌱', title: 'Nouvelles cartes', sub: t.left ? plural(t.left, 'carte à découvrir', 'cartes à découvrir') : plural(t.done, 'carte découverte', 'cartes découvertes'), href: hrefs.review({ mode: 'new' }) };
    case 'studied': return { icon: '📖', title: 'Cours', sub: plural(t.done, 'séance faite', 'séances faites'), href: hrefs.programme() };
    case 'qcm': return { icon: '✅', title: 'QCM', sub: t.ok ? plural(t.done, 'question faite', 'questions faites') : plural(t.left, 'question'), href: hrefs.quiz() };
    case 'ex': {
      const g = t.ok ? null : suggestGen(ctx.cat, ctx.state, study);
      return { icon: '🧮', title: 'Un exercice chiffré', sub: g ? 'UE ' + g.ue + ' · ' + g.title : plural(t.done, 'exercice fait', 'exercices faits'), href: hrefs.exercises(g ? { id: g.id } : {}) };
    }
    default: return itemInfo(ctx.cat, t.item);
  }
}

function session(ctx, study, tasks, rest) {
  if (study.plan.phase === 'over' && !tasks.length) return emptyBox('Toutes les épreuves sont passées. Bravo ! 🎉');
  if (rest && !tasks.length) return emptyBox('Jour de repos : rien au programme. Profites-en, la mémoire se consolide aussi en se reposant. 😴');
  if (!tasks.length) return emptyBox('Rien à faire pour le moment 🎉');
  const rows = tasks.map((t) => ({ t, d: describe(ctx, study, t) }));
  const next = rows.find((x) => !x.t.ok);
  const min = tasks.reduce((a, t) => a + (t.ok ? 0 : t.min), 0);
  return h('div', { class: 'today' },
    rest ? h('p', { class: 'muted small' }, 'Jour de repos : seulement tes révisions dues, si tu en as envie.') : null,
    h('ol', { class: 'tasks' }, rows.map(({ t, d }) => h('li', { class: t.ok ? 'done' : null },
      h('a', { href: d.href },
        h('span', { class: 'task-ico', 'aria-hidden': 'true' }, t.ok ? '✔️' : d.icon),
        h('span', { class: 'task-main' }, h('strong', null, d.title), h('span', { class: 'muted' }, d.sub)),
        t.ok ? h('span', { class: 'sr' }, 'fait') : h('span', { class: 'task-min' }, t.min ? '≈ ' + minutesLabel(t.min) : ''))))),
    next
      ? h('a', { class: 'btn primary big block', href: next.d.href }, (rows.some((x) => x.t.ok) ? 'Continuer : ' : 'Commencer : ') + next.d.title.toLowerCase())
      : h('p', { class: 'center done-msg' }, 'Séance du jour terminée 🎉 Reviens demain, ou avance un peu dans le programme.'),
    next ? h('p', { class: 'muted small center' }, 'Reste environ ' + minutesLabel(min)) : null);
}

function info(cat) {
  const meta = cat.meta;
  if (!meta.verifiedOn) return null;
  return h('div', { class: 'info' },
    h('strong', null, '📅 Contenu vérifié le ' + meta.verifiedOn),
    h('div', null, meta.programme),
    meta.verificationNote ? h('div', null, meta.verificationNote) : null,
    h('div', null, 'Les chiffres qui changent avec les années portent une pastille 📅 avec la date de la règle.'));
}
