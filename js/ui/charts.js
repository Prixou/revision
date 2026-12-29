// Graphiques simples en HTML/CSS : une seule série, une seule couleur, valeur au toucher ou au survol,
// et tableau équivalent pour la lecture d'écran.
import { h } from './dom.js';

// Histogramme. data : [{ label, value, tip, on }] ; `on` met une colonne en avant (aujourd'hui).
// `ref` : { value, label } trace une ligne de référence (objectif).
export function columns(data, { title, unit = '', ref = null, every = 1 } = {}) {
  const max = Math.max(1, ref ? ref.value : 0, ...data.map((d) => d.value));
  const readout = h('div', { class: 'chart-read', 'aria-live': 'off' });
  const idle = () => {
    const top = data.reduce((a, d) => (d.value > a.value ? d : a), data[0]);
    readout.textContent = top && top.value ? 'Maximum : ' + top.value + unit + ' (' + (top.tip || top.label) + ')' : 'Aucune donnée pour le moment';
  };
  const show = (d) => { readout.textContent = ''; readout.append(h('strong', null, d.value + unit), ' · ' + (d.tip || d.label)); };
  const plot = h('div', { class: 'chart-plot', style: '--n:' + data.length },
    ref && ref.value ? h('div', { class: 'chart-ref', style: 'bottom:' + (100 * ref.value / max) + '%' }, h('span', null, ref.label)) : null,
    data.map((d) => h('button', {
      class: 'chart-col' + (d.on ? ' on' : ''), type: 'button', 'aria-label': (d.tip || d.label) + ' : ' + d.value + unit,
      onpointerenter: () => show(d), onfocus: () => show(d), onclick: () => show(d), onpointerleave: idle, onblur: idle,
    }, h('span', { class: 'chart-bar', style: 'height:' + (d.value ? Math.max(2, 100 * d.value / max) : 0) + '%' }))));
  const axis = h('div', { class: 'chart-axis', style: '--n:' + data.length, 'aria-hidden': 'true' },
    data.map((d, i) => h('span', null, i % every === 0 ? d.label : '')));
  idle();
  return h('figure', { class: 'chart' }, title ? h('figcaption', null, title) : null, readout, plot, axis);
}

// Jauge horizontale avec libellé et valeur.
export function meter(label, value, { sub, href, valueLabel } = {}) {
  const p = Math.max(0, Math.min(100, Math.round(100 * value)));
  return h(href ? 'a' : 'div', { class: 'meter', href },
    h('div', { class: 'meter-head' }, h('span', { class: 'meter-l' }, label), h('span', { class: 'meter-v' }, valueLabel || p + ' %')),
    h('div', { class: 'bar', role: 'img', 'aria-label': label + ' : ' + p + ' %' }, h('span', { style: 'width:' + p + '%' })),
    sub ? h('div', { class: 'meter-s' }, sub) : null);
}

// Calendrier d'activité : une case par jour, du plus ancien au plus récent, colonnes = semaines (lundi en haut).
// cells : [{ day, value, tip }] ; l'intensité suit la valeur (une seule teinte, du clair au foncé).
export function heatmap(cells, { title, unit = '' } = {}) {
  const max = Math.max(1, ...cells.map((c) => c.value || 0));
  const readout = h('div', { class: 'chart-read' }, 'Touche une case pour voir le détail');
  const level = (v) => (!v ? 0 : Math.min(4, Math.ceil(4 * v / max)));
  return h('figure', { class: 'chart' }, title ? h('figcaption', null, title) : null, readout,
    h('div', { class: 'heat' }, cells.map((c) => (c.day == null
      ? h('span', { class: 'heat-c none' })
      : h('button', {
          class: 'heat-c l' + level(c.value), type: 'button', 'aria-label': c.tip + ' : ' + c.value + unit,
          onpointerenter: () => { readout.textContent = c.tip + ' : ' + c.value + unit; },
          onfocus: () => { readout.textContent = c.tip + ' : ' + c.value + unit; },
          onclick: () => { readout.textContent = c.tip + ' : ' + c.value + unit; },
        })))));
}
