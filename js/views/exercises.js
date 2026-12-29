// Exercices chiffrés : un énoncé tiré au sort, des réponses vérifiées, un corrigé pas à pas.
import { h, vibrate } from '../ui/dom.js';
import { blocks, datedNote, emptyBox, flagButton, ueChips } from '../ui/components.js';
import { hrefs } from '../ui/router.js';
import { answerText, build, isRight } from '../gen/kit.js';
import { newSeed } from '../core/random.js';
import { track } from '../core/journal.js';
import { today } from '../core/dates.js';

const LEVELS = { 1: 'Base', 2: 'Examen', 3: 'Difficile' };

export function exercisesView(ctx, params) {
  const g = params.id ? ctx.cat.gens.find((x) => x.id === params.id) : null;
  return g ? exercise(ctx, g, Number(params.seed) || newSeed()) : list(ctx, params);
}

function status(r) {
  if (!r) return ['', 'pas encore essayé'];
  return r.run >= 2 ? ['✅ ', 'réussi ' + r.run + ' fois de suite'] : ['🔁 ', r.ok + ' réussite' + (r.ok > 1 ? 's' : '') + ' sur ' + r.n];
}

function list(ctx, params) {
  const { cat, state } = ctx;
  const ue = cat.hasUe(params.ue) ? params.ue : '';
  const gens = cat.gensFor(ue);
  const groups = [];
  gens.forEach((g) => {
    const c = cat.chapter(g.ue, g.ch);
    const title = (ue ? '' : 'UE ' + g.ue + ' · ') + (c ? c.title : cat.ues[g.ue]);
    const last = groups.find((x) => x.title === title);
    if (last) last.items.push(g); else groups.push({ title, items: [g] });
  });
  ctx.render(h('div', null,
    h('h1', { class: 'page-title' }, 'Exercices chiffrés'),
    h('p', { class: 'muted' }, 'Les chiffres changent à chaque essai. Un exercice est acquis quand tu le réussis deux fois de suite sans aide.'),
    ueChips(cat, ue, (val) => { location.hash = hrefs.exercises({ ue: val }); }),
    gens.length ? groups.map((grp) => h('section', null, h('h3', { class: 'part-title' }, grp.title),
      h('div', { class: 'card-list' }, grp.items.map((g) => {
        const [mark, text] = status(state.gen[g.id]);
        return h('a', { class: 'row link', href: hrefs.exercises({ id: g.id }) }, h('div', { class: 'row-main grow' },
          h('strong', null, mark + g.title), h('div', { class: 'muted small' }, LEVELS[g.level] + ' · ' + text)));
      }))))
      : emptyBox('Cette UE s\'évalue surtout à l\'écrit : entraîne-toi plutôt avec les cas pratiques et les sujets blancs.')));
  return {};
}

function exercise(ctx, g, seed) {
  const { cat, state, store } = ctx;
  const ex = build(g, seed);
  const chapter = cat.chapter(g.ue, g.ch);
  let checked = false;

  const inputs = ex.fields.map((f, i) => {
    const id = 'f' + i;
    if (f.type === 'choice') {
      return h('select', { id }, h('option', { value: '' }, 'Choisir…'), f.options.map((o, k) => h('option', { value: k }, o)));
    }
    return h('input', { id, type: 'text', inputmode: f.type === 'account' ? 'numeric' : 'decimal', autocomplete: 'off', placeholder: f.type === 'account' ? 'n° de compte' : f.unit || '', enterkeyhint: i + 1 < ex.fields.length ? 'next' : 'done' });
  });
  const marks = ex.fields.map(() => h('div', { class: 'field-mark' }));
  const after = h('div', null);
  const dock = h('div', { class: 'dock' });
  const skip = h('p', { class: 'center' }, h('button', { class: 'btn-text', type: 'button', onclick: () => check(true) }, 'Je ne sais pas : voir le corrigé'));

  function check(giveUp) {
    if (checked) return;
    const results = ex.fields.map((f, i) => isRight(f, inputs[i].value));
    if (!giveUp && inputs.some((el) => el.value === '') && !confirm('Des réponses sont vides. Vérifier quand même ?')) return;
    checked = true;
    skip.remove();
    const ok = results.every(Boolean);
    const rec = state.gen[g.id] || { n: 0, ok: 0, run: 0 };
    state.gen[g.id] = { n: rec.n + 1, ok: rec.ok + (ok ? 1 : 0), run: ok ? rec.run + 1 : 0, last: today(ctx.now()) };
    track(state, ctx.now(), { ex: 1, exOk: ok ? 1 : 0 });
    store.save();
    vibrate(ok ? 10 : 40);
    ex.fields.forEach((f, i) => {
      inputs[i].disabled = true;
      inputs[i].closest('.field').classList.add(results[i] ? 'ok' : 'ko');
      marks[i].textContent = results[i] ? '✓ Juste' : '✗ Réponse : ' + answerText(f);
    });
    const good = results.filter(Boolean).length;
    after.append(
      h('div', { class: 'feedback ' + (ok ? 'ok' : 'ko') }, h('strong', null, ok ? '✓ Tout est juste.' : good + ' réponse' + (good > 1 ? 's' : '') + ' juste' + (good > 1 ? 's' : '') + ' sur ' + results.length + '.'), ok && state.gen[g.id].run === 1 ? ' Refais-le une fois avec d\'autres chiffres pour le valider.' : ''),
      h('h2', null, 'Corrigé pas à pas'), h('div', { class: 'solution' }, blocks(ex.solution)), datedNote(ex),
      h('div', { class: 'card-tools' }, chapter ? h('a', { class: 'btn-text', href: hrefs.chapter(chapter.key) }, '📖 ' + chapter.title) : null, flagButton(ctx, g.id + '#' + seed)));
    dock.replaceChildren(h('button', { class: 'btn primary big block', type: 'button', onclick: () => { exercise(ctx, g, newSeed()); } }, 'Nouvel énoncé'));
    after.querySelector('.feedback').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  dock.append(h('button', { class: 'btn primary big block', type: 'button', onclick: () => check(false) }, 'Vérifier mes réponses'));
  const form = h('form', { class: 'fields', onsubmit: (e) => { e.preventDefault(); check(false); } },
    ex.fields.map((f, i) => h('div', { class: 'field' }, h('label', { for: 'f' + i }, f.label + (f.type === 'num' && f.unit ? ' (' + f.unit + ')' : '')), inputs[i], marks[i])),
    h('button', { type: 'submit', hidden: true }));

  ctx.render(h('div', null,
    h('a', { class: 'back', href: hrefs.exercises({ ue: g.ue }) }, '← Exercices chiffrés'),
    h('div', { class: 'flash-ue' }, cat.ueShort(g.ue) + ' · ' + LEVELS[g.level]),
    h('h1', { class: 'page-title' }, g.title),
    h('div', { class: 'case-text' }, blocks(ex.enonce)),
    h('h2', null, 'Tes réponses'), form,
    skip, after, dock));
  return {};
}
