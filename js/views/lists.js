// Listes consultables et filtrables : mes cartes, fiches de cours, formulaire, lexique.
import { h } from '../ui/dom.js';
import { ueChips, ueSelect, datedNote, offProgramme, paragraphs } from '../ui/components.js';
import { hrefs } from '../ui/router.js';
import { matches } from '../core/search.js';
import { kindOf } from '../core/catalog.js';
import { isStrong } from '../core/srs.js';
import { frDay } from '../core/dates.js';
import { KIND_BADGE, PAGE } from '../config.js';

// Fabrique d'une vue « recherche + filtre par UE + liste paginée ».
//   source(ctx, ue) -> éléments ; text(item) -> texte recherché ; row(ctx, item, refresh) -> nœud
//   hash(ue) -> adresse après changement d'UE ; extras(ctx, ue, refresh) -> nœud placé avant la liste
function listView(cfg) {
  return function view(ctx, params) {
    const ue = ctx.cat.hasUe(params.ue) ? params.ue : '';
    let term = params.q || '';
    let shown = PAGE;

    const list = h('div', { class: 'card-list' });
    const box = h('input', { type: 'search', placeholder: cfg.placeholder, 'aria-label': 'Rechercher', value: term });

    function refresh() {
      list.textContent = '';
      const items = cfg.source(ctx, ue).filter((it) => matches(cfg.text(it), term));
      list.appendChild(h('p', { class: 'muted small' }, items.length + ' ' + cfg.unit + (items.length > 1 ? 's' : '')));
      if (!items.length) list.appendChild(h('div', { class: 'card-empty' }, 'Aucun résultat.'));
      items.slice(0, shown).forEach((it) => list.appendChild(cfg.row(ctx, it, refresh)));
      if (items.length > shown) {
        list.appendChild(h('button', { class: 'btn block', type: 'button', onclick: () => { shown += PAGE; refresh(); } },
          'Afficher plus (' + (items.length - shown) + ' restantes)'));
      }
    }
    box.addEventListener('input', () => { term = box.value; shown = PAGE; refresh(); });

    ctx.render(h('div', null,
      h('h1', { class: 'page-title' }, cfg.title),
      ueChips(ctx.cat, ue, (val) => { location.hash = cfg.hash(val, term); }),
      box, cfg.extras ? cfg.extras(ctx, ue, refresh) : null, list));
    refresh();
    return {};
  };
}

// Repère au-dessus du titre : UE et chapitre.
function where(ctx, item) {
  const c = item.ch ? ctx.cat.chapter(item.ue, item.ch) : null;
  return ctx.cat.ueShort(item.ue) + (c ? ' · ' + c.title : '');
}

function plainRow(ctx, title, bodyNode, item) {
  return h('div', { class: 'row' },
    h('div', { class: 'row-main' },
      h('div', { class: 'flash-ue' }, where(ctx, item)),
      h('div', null, h('strong', null, title), offProgramme(item)),
      bodyNode, datedNote(item)));
}

// ---------- Fiches de cours ----------

export const notesView = listView({
  title: 'Fiches de cours',
  placeholder: 'Rechercher dans les fiches de cours…',
  unit: 'fiche',
  hash: hrefs.notes,
  source: (ctx, ue) => ctx.cat.notesFor(ue),
  text: (n) => n.q + ' ' + n.a,
  row: (ctx, n) => plainRow(ctx, n.q, h('div', { class: 'note-body' }, paragraphs(n.a)), n),
});

// ---------- Formulaire ----------

export const formulasView = listView({
  title: 'Formulaire',
  placeholder: 'Rechercher une formule…',
  unit: 'formule',
  hash: hrefs.formulas,
  source: (ctx, ue) => ctx.cat.cardsFor(ue, 'formule'),
  text: (c) => c.q + ' ' + c.a,
  row: (ctx, c) => plainRow(ctx, c.q, h('div', { class: 'formula' }, c.a), c),
});

// ---------- Lexique ----------

export const glossaryView = listView({
  title: 'Lexique',
  placeholder: 'Rechercher un terme…',
  unit: 'terme',
  hash: hrefs.glossary,
  source: (ctx, ue) => ctx.cat.glossaryFor(ue).slice().sort((a, b) => a.term.localeCompare(b.term, 'fr')),
  text: (g) => g.term + ' ' + g.def,
  row: (ctx, g) => plainRow(ctx, g.term, h('div', { class: 'muted' }, g.def), g),
});

// ---------- Mes cartes : toutes les flashcards, ajout, cartes masquées ----------

export const cardsView = listView({
  title: 'Mes cartes',
  placeholder: 'Rechercher une flashcard…',
  unit: 'flashcard',
  hash: hrefs.cards,
  source: (ctx, ue) => ctx.state.custom.concat(ctx.cat.allCards).filter((c) => !ue || String(c.ue) === ue),
  text: (c) => c.q + ' ' + c.a,
  row(ctx, c, refresh) {
    const { state, store } = ctx;
    const custom = state.custom.some((x) => x.id === c.id);
    const p = state.progress[c.id];
    const badge = KIND_BADGE[kindOf(c)];
    const status = state.hidden[c.id] ? 'masquée' : !p ? 'jamais vue' : (isStrong(p) ? 'solide' : 'en cours') + ', à revoir le ' + frDay(p.due);
    return h('div', { class: 'row' },
      h('div', { class: 'row-main' },
        h('div', { class: 'flash-ue' }, where(ctx, c) + (badge ? ' · ' + badge : '') + (custom ? ' · perso' : '')),
        h('div', null, h('strong', null, c.q), offProgramme(c)),
        h('div', { class: 'muted' }, c.a),
        h('div', { class: 'muted small' }, status),
        datedNote(c)),
      state.hidden[c.id] ? h('button', { class: 'btn small', type: 'button', onclick: () => { delete state.hidden[c.id]; store.save(); refresh(); } }, 'Réactiver') : null,
      custom ? h('button', { class: 'btn small danger', type: 'button', onclick: () => removeCard(ctx, c.id, refresh) }, 'Supprimer') : null);
  },
  extras: addForm,
});

function addForm(ctx, ue, refresh) {
  const fUe = ueSelect(ctx.cat, 'new-ue', ue || ctx.cat.ueKeys[0]);
  const fQ = h('textarea', { rows: 2, required: true, placeholder: 'Question (ex. Formule du BFR ?)' });
  const fA = h('textarea', { rows: 3, required: true, placeholder: 'Réponse' });
  const form = h('form', {
    class: 'form',
    onsubmit: (e) => {
      e.preventDefault();
      const q = fQ.value.trim(), a = fA.value.trim();
      if (!q || !a) return;
      ctx.state.custom.push({ id: 'c-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ue: Number(fUe.value), q, a });
      ctx.store.save();
      fQ.value = ''; fA.value = '';
      refresh();
      fQ.focus();
    },
  }, fUe, fQ, fA, h('button', { class: 'btn primary big block', type: 'submit' }, 'Ajouter la carte'));
  return h('details', { class: 'add' }, h('summary', null, '➕ Ajouter ma propre carte'), form);
}

function removeCard(ctx, id, refresh) {
  if (!confirm('Supprimer cette carte ?')) return;
  ctx.state.custom = ctx.state.custom.filter((c) => c.id !== id);
  delete ctx.state.progress[id];
  ctx.store.save();
  refresh();
}
