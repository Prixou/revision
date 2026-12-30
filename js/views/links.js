// Sources officielles et ressources externes (liste maintenue dans data/links.json).
import { h } from '../ui/dom.js';
import { ueChips, emptyBox, notice } from '../ui/components.js';
import { hrefs } from '../ui/router.js';

export function linksView(ctx, params) {
  const { cat } = ctx;
  const ue = cat.hasUe(params.ue) ? params.ue : '';
  const items = cat.links.filter((l) => !ue || !l.ue || String(l.ue) === ue);
  const groups = {};
  items.forEach((l) => { (groups[l.cat || 'Autres'] = groups[l.cat || 'Autres'] || []).push(l); });

  ctx.render(h('div', null,
    h('h1', { class: 'page-title' }, 'Sources et annales'),
    h('p', { class: 'muted' }, 'Les textes officiels, les sites pour vérifier une règle et les anciens sujets. Ces liens ouvrent des sites externes.'),
    ueChips(cat, ue, (val) => { location.hash = hrefs.links(val); }),
    notice('✂️ Avant d\'ouvrir une annale', 'Le programme a changé pour la session 2027 : vois ce qui est à garder et ce qui est à sauter.', { href: hrefs.exams(ue) }),
    items.length
      ? Object.keys(groups).map((g) => h('div', null,
          h('h2', null, g),
          h('div', { class: 'card-list' }, groups[g].map((l) => h('a', { class: 'row link', href: l.url, target: '_blank', rel: 'noopener noreferrer' },
            h('div', { class: 'row-main' },
              h('div', null, h('strong', null, l.titre)),
              l.description ? h('div', { class: 'muted' }, l.description) : null))))))
      : emptyBox('Aucune source enregistrée.'),
    h('p', { class: 'muted small' }, 'Voix des cours : voix de synthèse ',
      h('a', { href: 'https://kyutai.org/pocket-tts', target: '_blank', rel: 'noopener noreferrer' }, 'Pocket TTS'), ', de Kyutai (licence CC BY 4.0).')));
  return {};
}
