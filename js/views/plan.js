// Calendrier de révision jusqu'aux épreuves, recalculé chaque jour à partir de ce qui reste à faire.
import { h } from '../ui/dom.js';
import { minutesLabel, notice } from '../ui/components.js';
import { hrefs } from '../ui/router.js';
import { itemInfo } from '../ui/items.js';
import { addDays, frDay, weekday } from '../core/dates.js';
import { PHASES } from '../core/plan.js';
import { calendarFile } from '../core/ics.js';
import { download } from '../ui/files.js';

export function planView(ctx) {
  const { cat, store } = ctx;
  const study = ctx.study();
  const { plan } = study;
  const { settings } = store;

  if (!plan.days.length) {
    ctx.render(h('div', null, h('h1', { class: 'page-title' }, 'Mon plan'), notice('🎓 Aucune épreuve à venir', 'Vérifie les dates dans « Épreuves ».', { href: hrefs.exams() })));
    return {};
  }

  const over = plan.pace.minutes > settings.minutes * 1.15;
  const weeks = [];
  plan.days.forEach((d) => {
    const monday = addDays(d.day, -((weekday(d.day) + 6) % 7));
    const w = weeks[weeks.length - 1];
    if (w && w.monday === monday) w.days.push(d); else weeks.push({ monday, days: [d] });
  });

  ctx.render(h('div', null,
    h('h1', { class: 'page-title' }, 'Mon plan de révision'),
    h('p', { class: 'muted' }, 'Le plan se recalcule tout seul chaque jour : une séance manquée est répartie sur les jours suivants.'),
    h('div', { class: 'phases' }, ['learn', 'consolidate', 'final'].map((k) => h('div', { class: 'phase' + (plan.phase === k ? ' on' : '') },
      h('strong', null, PHASES[k].label),
      h('span', null, { learn: 'jusqu\'au ' + frDay(plan.learnEnd), consolidate: 'jusqu\'au ' + frDay(addDays(plan.finalStart, -1)), final: 'jusqu\'au ' + frDay(plan.last) }[k])))),
    h('div', { class: over ? 'notice warn' : 'notice' },
      h('strong', null, '⏱️ Rythme : environ ' + minutesLabel(plan.pace.minutes) + ' par jour d\'étude'),
      h('div', null, plan.pace.sessions + ' séances de cours sur ' + plan.pace.days + ' jours, et ' + study.newPerDay + ' nouvelles cartes par jour. Les cas pratiques et les sujets blancs s\'ajoutent, surtout en fin de semaine.'),
      over ? h('div', null, 'C\'est plus que les ' + minutesLabel(settings.minutes) + ' prévues dans tes réglages. Trois leviers : un jour de travail en plus, moins de nouvelles cartes par jour, ou moins d\'UE cette année.') : null),
    h('div', { class: 'duo' },
      h('a', { class: 'btn', href: hrefs.settings() }, '⚙️ Ajuster'),
      h('button', { class: 'btn', type: 'button', onclick: () => download('revision-dcg.ics', calendarFile(cat, study, settings), 'text/calendar') }, '📅 Agenda (.ics)')),
    weeks.map((w, i) => h('details', { class: 'week', open: i === 0 },
      h('summary', null, 'Semaine du ' + frDay(w.monday), h('span', { class: 'muted small' }, summary(w.days))),
      w.days.map((d) => h('div', { class: 'day' + (d.day === study.today ? ' today' : '') },
        h('div', { class: 'day-h' }, frDay(d.day, true)),
        h('div', { class: 'day-items' }, d.items.length
          ? d.items.map((it) => { const x = itemInfo(cat, it); return h('a', { class: 'day-item ' + it.type, href: x.href }, h('span', { 'aria-hidden': 'true' }, x.icon + ' '), h('strong', null, x.title), h('span', { class: 'muted' }, ' ' + x.sub)); })
          : h('span', { class: 'muted' }, 'Repos, ou simplement tes cartes du jour'))))))));
  return {};
}

function summary(days) {
  const n = (type) => days.reduce((a, d) => a + d.items.filter((i) => i.type === type).length, 0);
  const parts = [[n('chapter'), 'séance', 'séances'], [n('case'), 'cas', 'cas'], [n('mock'), 'sujet blanc', 'sujets blancs'], [n('exam'), 'épreuve', 'épreuves']];
  return parts.filter((p) => p[0]).map((p) => p[0] + ' ' + (p[0] > 1 ? p[2] : p[1])).join(' · ');
}
