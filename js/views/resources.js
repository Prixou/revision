// Onglet « Plus » : ressources, suivi, réglages, et recherche dans tout le contenu.
import { h } from '../ui/dom.js';
import { ueChips, emptyBox, hubTile } from '../ui/components.js';
import { hrefs } from '../ui/router.js';
import { matches } from '../core/search.js';
import { memosFor } from '../core/memos.js';

export function resourcesView(ctx, params) {
  const { cat, state } = ctx;
  const ue = cat.hasUe(params.ue) ? params.ue : '';
  const box = h('input', { type: 'search', placeholder: 'Rechercher partout…', 'aria-label': 'Recherche globale' });
  const form = h('form', { class: 'search-form', onsubmit: (e) => {
    e.preventDefault();
    const q = box.value.trim();
    if (q) location.hash = hrefs.search(q);
  } }, box);

  ctx.render(h('div', null,
    h('h1', { class: 'page-title' }, 'Plus'),
    form,
    h('div', { class: 'hub' },
      hubTile(hrefs.plan(), '🗓️', 'Mon plan', null, 'Calendrier jusqu\'aux épreuves'),
      hubTile(hrefs.stats(), '📈', 'Mon suivi', null, 'Préparation, activité, notes, diplôme'),
      hubTile(hrefs.exams(), '🎓', 'Épreuves', null, 'Dates, format, méthode'),
      hubTile(hrefs.settings(), '⚙️', 'Réglages', null, 'Rythme, sauvegarde, UE préparées')),
    h('h2', null, 'Ressources'),
    ueChips(cat, ue, (val) => { location.hash = hrefs.resources(val); }),
    h('div', { class: 'hub' },
      hubTile(hrefs.essential(ue), '🎧', 'L\'essentiel à écouter', null, 'Points à retenir et pièges de chaque chapitre'),
      hubTile(hrefs.synth(ue), '🗺️', 'Synthèses et tableaux', cat.synthFor(ue).length, 'Comparatifs, schémas, à retenir'),
      hubTile(hrefs.formulas(ue), '🧩', 'Formulaire', cat.cardsFor(ue, 'formule').length, 'Toutes les formules'),
      hubTile(hrefs.notes(ue), '📖', 'Fiches de cours', cat.notesFor(ue).length, 'Toutes les fiches, avec recherche'),
      hubTile(hrefs.glossary(ue), '🔤', 'Lexique', cat.glossaryFor(ue).length, 'Définitions de A à Z'),
      hubTile(hrefs.cards(ue), '🗂️', 'Mes cartes', cat.cardsFor(ue, '', state.custom).length, 'Toutes les flashcards, ajout de cartes'),
      hubTile(hrefs.memos(ue), '✍️', 'Mon carnet', memosFor(cat, state, ue).length || null, 'Tes notes et tes erreurs à relire'),
      hubTile(hrefs.links(ue), '🔗', 'Sources et annales', cat.links.length || null, 'Textes officiels, sujets zéro, anciens sujets'))));
  return {};
}

// Recherche globale : un bloc de résultats par type de ressource.
export function searchView(ctx, params) {
  const { cat, state } = ctx;
  const term = params.q || '';
  const box = h('input', { type: 'search', value: term, placeholder: 'Rechercher…', 'aria-label': 'Recherche globale' });
  const form = h('form', { class: 'search-form', onsubmit: (e) => {
    e.preventDefault();
    location.hash = hrefs.search(box.value.trim());
  } }, box);

  const LIMIT = 8;
  const has = (...texts) => matches(texts.join(' '), term);
  const groups = term ? [
    { label: 'Mon carnet', items: memosFor(cat, state).filter((m) => has(m.title, m.text)), title: (m) => m.title, sub: (m) => m.text, href: () => hrefs.memos() },
    { label: 'Chapitres', items: cat.chapters.filter((c) => has(c.title, (c.notions || []).join(' '))), title: (c) => c.title, sub: () => '', href: (c) => hrefs.chapter(c.key) },
    { label: 'Fiches de cours', items: cat.notes.filter((n) => has(n.q, n.a)), title: (n) => n.q, sub: (n) => n.a, more: hrefs.notes('', term) },
    { label: 'Synthèses', items: cat.synth.filter((s) => has(s.title, s.summary || '')), title: (s) => s.title, sub: (s) => s.summary || '', href: (s) => hrefs.synth(s.ue, s.id) },
    { label: 'Lexique', items: cat.glossary.filter((g) => has(g.term, g.def)), title: (g) => g.term, sub: (g) => g.def, more: hrefs.glossary('', term) },
    { label: 'Flashcards', items: cat.cardsFor('', '', state.custom).filter((c) => has(c.q, c.a)), title: (c) => c.q, sub: (c) => c.a, more: hrefs.cards('', term) },
    { label: 'Exercices chiffrés', items: cat.gens.filter((g) => has(g.title)), title: (g) => g.title, sub: () => '', href: (g) => hrefs.exercises({ id: g.id }) },
    { label: 'Cas pratiques', items: cat.cases.filter((c) => has(c.title, c.theme || '')), title: (c) => c.title, sub: (c) => c.theme || '', href: (c) => hrefs.cases({ id: c.id }) },
  ].filter((g) => g.items.length) : [];

  ctx.render(h('div', null,
    h('h1', { class: 'page-title' }, 'Recherche'),
    form,
    term && !groups.length ? emptyBox('Aucun résultat pour « ' + term + ' ».') : null,
    groups.map((g) => h('section', null,
      h('h2', null, g.label + ' (' + g.items.length + ')'),
      h('div', { class: 'card-list' },
        g.items.slice(0, LIMIT).map((it) => h(g.href ? 'a' : 'div', { class: 'row' + (g.href ? ' link' : ''), href: g.href ? g.href(it) : null },
          h('div', { class: 'row-main grow' },
            h('div', { class: 'flash-ue' }, cat.ueShort(it.ue)),
            h('div', null, h('strong', null, g.title(it))),
            g.sub(it) ? h('div', { class: 'muted clamp' }, g.sub(it)) : null))),
        g.more && g.items.length > LIMIT ? h('a', { class: 'btn block', href: g.more }, 'Tout voir (' + g.items.length + ')') : null)))));
  return {};
}
