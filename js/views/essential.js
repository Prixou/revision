// « L'essentiel » d'une UE : points à retenir et erreurs fréquentes de chaque chapitre, à écouter d'une traite, à relire ou à imprimer.
import { h } from '../ui/dom.js';
import { emptyBox, keyPoints, minutesLabel, plural, printButton, ueChips } from '../ui/components.js';
import { hrefs } from '../ui/router.js';
import { follower, speechPlayer } from '../ui/speech.js';
import { essentialLines, speechMinutes, speechParts } from '../core/speech.js';

const spokenParts = (chapters) => speechParts(essentialLines(chapters));

// « 25 chapitres en 13 min »
export function essentialSummary({ chapters, track }) {
  const minutes = track ? Math.round(track.t / 60) : speechMinutes(spokenParts(chapters));
  return plural(chapters.length, 'chapitre') + ' en ' + minutesLabel(minutes) + ' : ce qu\'il faut retenir et les erreurs fréquentes.';
}

export function essentialView(ctx, params) {
  const { cat, store } = ctx;
  const ue = cat.hasUe(params.ue) ? params.ue : cat.ueKeys[0];
  const essential = cat.essentialFor(ue);
  const { chapters, track } = essential;
  const titles = {}, sections = {};
  chapters.forEach((c) => { titles[c.lesson.id] = c.title; });

  const player = chapters.length ? speechPlayer({
    store, parts: spokenParts(chapters), track, label: 'Écouter l\'essentiel',
    title: (id) => (titles[id] || 'L\'essentiel') + ' · ' + cat.ueShort(ue), onPart: follower(sections, 'start'),
  }) : null;
  chapters.forEach((c) => {
    const { retenir, pieges } = keyPoints(c.lesson);
    sections[c.lesson.id] = h('section', null,
      h('div', { class: 'essential-head' },
        h('h2', null, c.title),
        player ? h('button', { class: 'btn small', type: 'button', 'aria-label': 'Écouter à partir de : ' + c.title, onclick: () => player.from(c.lesson.id) }, '▶') : null),
      retenir, pieges,
      h('a', { class: 'btn-text no-print', href: hrefs.chapter(c.key) }, 'Voir le cours →'));
  });
  const jumpTo = (c) => sections[c.lesson.id].scrollIntoView({ block: 'start', behavior: 'smooth' });

  ctx.render(h('div', { class: 'essential' },
    h('a', { class: 'back', href: hrefs.programme(ue) }, '← ' + cat.ueShort(ue)),
    h('h1', { class: 'page-title' }, 'L\'essentiel · ' + cat.ues[ue]),
    ueChips(cat, ue, (val) => { location.hash = hrefs.essential(val); }, false),
    chapters.length ? h('p', { class: 'muted' }, essentialSummary(essential)) : emptyBox('Les cours de cette UE arrivent bientôt.'),
    player ? player.node : null,
    chapters.length ? h('details', { class: 'info no-print' }, h('summary', null, 'Sommaire'),
      h('ol', { class: 'syn-list' }, chapters.map((c) => h('li', null, h('button', { class: 'btn-text', type: 'button', onclick: () => jumpTo(c) }, c.title))))) : null,
    chapters.map((c) => sections[c.lesson.id]),
    chapters.length ? h('p', { class: 'center' }, printButton('Imprimer l\'essentiel')) : null));
  return { dispose: player ? player.stop : null };
}
