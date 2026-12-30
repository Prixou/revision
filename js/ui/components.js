// Composants d'interface partagés par les vues.
import { h } from './dom.js';
import { clozeParts } from '../core/cloze.js';

// Pastille « règle datée » : précise l'année ou le texte de loi auquel le chiffre s'applique.
export function datedNote(item) {
  return item && item.d ? h('div', { class: 'dated' }, '📅 ' + item.d) : null;
}

// Élément hors du programme officiel : consultable, mais jamais proposé en révision.
export function offProgramme(item) {
  return item && item.hp ? h('span', { class: 'badge off' }, 'hors programme') : null;
}

export function chipRow(options, selected, onPick) {
  const box = h('div', { class: 'chips' });
  options.forEach((o) => {
    const on = String(selected) === String(o.key);
    box.appendChild(h('button', {
      class: 'chip' + (on ? ' on' : ''), type: 'button', 'aria-pressed': on ? 'true' : 'false',
      onclick: () => { if (!on) onPick(o.key); },
    }, o.label));
  });
  return box;
}

// Rangée de pastilles défilante pour filtrer par UE (adaptée au pouce). `all` : ajoute « Toutes ».
export function ueChips(cat, selected, onPick, all = true) {
  const opts = all ? [{ key: '', label: 'Toutes' }] : [];
  cat.ueKeys.forEach((k) => opts.push({ key: k, label: cat.ueShort(k) }));
  return chipRow(opts, selected, onPick);
}

export function ueSelect(cat, id, selected) {
  const sel = h('select', { id });
  cat.ueKeys.forEach((k) => sel.appendChild(h('option', { value: k, selected: String(selected) === k }, cat.ueLabel(k))));
  return sel;
}

// Onglets segmentés (liens).
export function seg(items) {
  return h('div', { class: 'seg seg' + items.length }, items.map((it) =>
    h('a', { class: 'seg-btn' + (it.on ? ' on' : ''), href: it.href }, it.label)));
}

export function tile(value, label, href) {
  return h(href ? 'a' : 'div', { class: 'tile', href }, h('div', { class: 'tile-v' }, String(value)), h('div', { class: 'tile-l' }, label));
}

export function progressBar(pct, label) {
  const p = Math.max(0, Math.min(100, Math.round(pct)));
  return h('div', { class: 'bar', role: 'img', 'aria-label': label || p + ' %' }, h('span', { style: 'width:' + p + '%' }));
}

// Tuile d'un hub : une rubrique sans contenu est masquée (count === 0) ; count null = rubrique sans compteur.
export function hubTile(href, icon, title, count, text) {
  if (count === 0) return null;
  return h('a', { class: 'hub-tile', href },
    h('span', { class: 'hub-ico', 'aria-hidden': 'true' }, icon),
    h('span', { class: 'hub-title' }, title, count != null ? h('span', { class: 'hub-count' }, String(count)) : null),
    h('span', { class: 'hub-text' }, text));
}

// Texte à trous : masqué ([…]) avant la réponse, mis en évidence après.
export function clozeNodes(text, reveal) {
  return clozeParts(text).map((p) => {
    if (p.text != null) return p.text;
    return h('span', { class: reveal ? 'cloze-hit' : 'cloze-blank' }, reveal ? p.blank : '[…]');
  });
}

// Mise en forme minimale dans un texte : **gras**. Tout le reste est affiché tel quel.
export function rich(text) {
  return String(text == null ? '' : text).split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? h('strong', null, part) : part));
}

// Tableau défilant horizontalement sur mobile. `num` : colonnes de chiffres alignées à droite ; `foot` : ligne de total.
export function tableNode(t) {
  const cell = (tag, c, i) => h(tag, { class: t.num && i > 0 ? 'num' : null }, rich(c));
  const row = (r) => h('tr', null, r.map((c, i) => cell(i === 0 ? 'th' : 'td', c, i)));
  // Première colonne étroite quand elle ne contient que des repères (1, 2, 4a, V1…).
  const codes = t.rows.every((r) => String(r[0]).length <= 4);
  return h('div', { class: 'tbl-wrap' },
    t.caption ? h('div', { class: 'tbl-cap' }, t.caption) : null,
    h('div', { class: 'tbl-scroll' },
      h('table', { class: 'tbl' + (codes ? ' codes' : '') },
        h('thead', null, h('tr', null, t.header.map((c, i) => cell('th', c, i)))),
        h('tbody', null, t.rows.map(row)),
        t.foot ? h('tfoot', null, row(t.foot)) : null)));
}

// Écriture comptable : lignes [compte, libellé, débit, crédit].
function entryNode(e) {
  return h('div', { class: 'tbl-wrap' },
    e.titre ? h('div', { class: 'tbl-cap' }, e.titre) : null,
    h('div', { class: 'tbl-scroll' },
      h('table', { class: 'tbl entry' },
        h('thead', null, h('tr', null, h('th', null, 'Compte'), h('th', null, 'Libellé'), h('th', { class: 'num' }, 'Débit'), h('th', { class: 'num' }, 'Crédit'))),
        h('tbody', null, e.lignes.map(([c, l, d, k]) => h('tr', { class: k ? 'credit' : null },
          h('th', null, c), h('td', null, l), h('td', { class: 'num' }, d || ''), h('td', { class: 'num' }, k || ''))))))
  );
}

// Paragraphes séparés par des retours à la ligne.
export function paragraphs(text) {
  return String(text || '').split('\n').filter(Boolean).map((p) => h('p', null, rich(p)));
}

// Contenu structuré (cours, exercices, sujets). Un bloc est un texte ou un objet :
//   { h } titre · { ul } / { ol } listes · { t } tableau · { e } écriture · { f } formule · { x } exemple · { w } piège
export function blocks(list) {
  return (Array.isArray(list) ? list : [list]).filter((b) => b != null && b !== '').map((b) => {
    if (typeof b !== 'object') return paragraphs(b);
    if (b.h) return h('h3', null, b.h);
    if (b.ul || b.ol) return h(b.ul ? 'ul' : 'ol', { class: 'syn-list' }, (b.ul || b.ol).map((x) => h('li', null, rich(x))));
    if (b.t) return tableNode(b.t);
    if (b.e) return entryNode(b.e);
    if (b.f) return h('div', { class: 'formula' }, paragraphs(b.f));
    if (b.x) return h('div', { class: 'callout ex' }, h('strong', null, '✏️ Exemple'), paragraphs(b.x));
    if (b.w) return h('div', { class: 'callout warn' }, h('strong', null, '⚠️ Attention'), paragraphs(b.w));
    return null;
  });
}

// Fin d'un cours : ce qu'il faut retenir et les erreurs fréquentes, ou null.
export function keyPoints(lesson) {
  const box = (tone, title, list) => (list && list.length ? h('div', { class: 'callout ' + tone }, h('strong', null, title), blocks([{ ul: list }])) : null);
  return { retenir: box('keep', '📌 À retenir', lesson.retenir), pieges: box('warn', '⚠️ Erreurs fréquentes', lesson.pieges) };
}

// Correction d'une question de cas ou de sujet blanc, suivie de son barème s'il existe.
export function correction(q) {
  return h('div', { class: 'case-a' }, blocks(q.a),
    q.bareme ? h('div', { class: 'bareme' }, h('strong', null, 'Barème'), h('ul', { class: 'syn-list' }, q.bareme.map((b) => h('li', null, b)))) : null);
}

export function emptyBox(text) { return h('div', { class: 'card-empty' }, text); }

// Encadré d'information cliquable ou non.
export function notice(title, body, { href, tone } = {}) {
  return h(href ? 'a' : 'div', { class: 'notice' + (tone ? ' ' + tone : '') + (href ? ' link' : ''), href },
    h('strong', null, title), body ? h('div', null, body) : null);
}

// Impression ou PDF : la mise en page est dans « @media print » (css/style.css).
export function printButton(label) {
  return h('button', { class: 'btn-text', type: 'button', onclick: () => window.print() }, '🖨️ ' + label);
}

// Bouton « signaler une erreur » : la note est gardée avec la progression et exportable depuis les réglages.
export function flagButton(ctx, id) {
  const { store } = ctx;
  const btn = h('button', { class: 'btn-text', type: 'button' });
  const paint = () => { btn.textContent = store.state.flags[id] != null ? '🚩 Signalé' : '⚐ Signaler une erreur'; };
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    const text = prompt('Qu\'est-ce qui te semble faux ? (laisse vide pour retirer le signalement)', store.state.flags[id] || '');
    if (text == null) return;
    if (text.trim()) store.state.flags[id] = text.trim(); else delete store.state.flags[id];
    store.save();
    paint();
  });
  paint();
  return btn;
}

export function plural(n, one, many) { return n + ' ' + (n > 1 ? many || one + 's' : one); }

export function minutesLabel(min) {
  const m = Math.max(1, Math.round(min));
  if (m < 60) return m + ' min';
  return Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + String(m % 60).padStart(2, '0') : '');
}
