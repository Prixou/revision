// Mon carnet : toutes mes notes personnelles, à relire avant chaque épreuve.
import { h } from '../ui/dom.js';
import { emptyBox, paragraphs, ueChips } from '../ui/components.js';
import { hrefs } from '../ui/router.js';
import { frDay } from '../core/dates.js';
import { memosFor } from '../core/memos.js';

const LINKS = { chapter: (k) => hrefs.chapter(k), case: (id) => hrefs.cases({ id }), mock: (id) => hrefs.mocks({ id }) };

export function memosView(ctx, params) {
  const { cat, state } = ctx;
  const ue = cat.hasUe(params.ue) ? params.ue : '';
  const list = memosFor(cat, state, ue);
  ctx.render(h('div', null,
    h('h1', { class: 'page-title' }, 'Mon carnet'),
    h('p', { class: 'muted small' }, 'Les notes que tu écris sous les cours, les cas et les sujets blancs. Relis-les avant chaque épreuve : ce sont tes erreurs, donc tes points à gagner.'),
    ueChips(cat, ue, (v) => { location.hash = hrefs.memos(v); }),
    list.length ? null : emptyBox('Aucune note pour l\'instant. Ouvre un cours ou un cas, puis « ✍️ Mes notes ».'),
    h('div', { class: 'card-list' }, list.map((m) => h('article', { class: 'memo' },
      h('div', { class: 'flash-ue' }, [m.ue && cat.ueShort(m.ue), frDay(m.at)].filter(Boolean).join(' · ')),
      h('h2', null, m.type ? h('a', { href: LINKS[m.type](m.key) }, m.title) : m.title),
      paragraphs(m.text))))));
  return {};
}
