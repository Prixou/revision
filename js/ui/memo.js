// Zone « Mes notes », enregistrée pendant la frappe.
import { h } from './dom.js';
import { today } from '../core/dates.js';
import { setMemo } from '../core/memos.js';

const DELAY = 400; // attente après la dernière touche (ms) : on n'enregistre pas à chaque lettre

// Texte d'aide après un entraînement.
export const MISTAKES = 'Mes erreurs, et ce que je ferai autrement la prochaine fois…';

export function memoBox({ state, store, now }, key, placeholder = 'Ce que je veux retenir, mes questions, mes astuces…') {
  let timer = 0;
  const save = () => { clearTimeout(timer); setMemo(state, key, area.value, today(now())); store.save(); };
  const area = h('textarea', { rows: 4, placeholder, 'aria-label': 'Mes notes', oninput: () => { clearTimeout(timer); timer = setTimeout(save, DELAY); }, onchange: save });
  const memo = state.memos[key];
  area.value = memo ? memo.t : '';
  return h('details', { class: 'add', open: !!memo }, h('summary', null, '✍️ Mes notes'), area);
}
