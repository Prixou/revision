// Réglages : rythme, jours de repos, UE préparées, sauvegarde et réinitialisation.
import { h } from '../ui/dom.js';
import { minutesLabel, notice } from '../ui/components.js';
import { hrefs } from '../ui/router.js';
import { download, share } from '../ui/files.js';
import { isValidBackup } from '../core/store.js';
import { frDay, today } from '../core/dates.js';

const DAYS = [[1, 'L', 'lundi'], [2, 'M', 'mardi'], [3, 'M', 'mercredi'], [4, 'J', 'jeudi'], [5, 'V', 'vendredi'], [6, 'S', 'samedi'], [0, 'D', 'dimanche']];
const RETENTION = [[0.85, '85 % (moins de révisions)'], [0.9, '90 % (conseillé)'], [0.93, '93 %'], [0.95, '95 % (beaucoup plus de révisions)']];

export function settingsView(ctx) {
  const { cat, store, state } = ctx;
  const { settings } = store;
  const study = ctx.study();
  const set = (patch) => { store.setSettings(patch); ctx.reroute(); };
  const ues = settings.ues || cat.ueKeys;

  const toggle = (list, x) => (list.includes(x) ? list.filter((y) => y !== x) : list.concat(x));

  ctx.render(h('div', null,
    h('h1', { class: 'page-title' }, 'Réglages'),
    h('div', { class: 'panel' },
      h('h2', null, 'Mon rythme'),
      field('Temps de travail par jour', select(settings.minutes, [30, 45, 60, 75, 90, 120, 150, 180].map((m) => [m, minutesLabel(m)]), (v) => set({ minutes: Number(v) }))),
      h('p', { class: 'muted small' }, 'Ton plan demande environ ' + minutesLabel(study.plan.pace.minutes || 1) + ' par jour d\'étude, hors cas pratiques et sujets blancs.'),
      h('div', { class: 'field' }, h('span', { class: 'label' }, 'Jours travaillés'),
        h('div', { class: 'days' }, DAYS.map(([d, l, name]) => h('button', {
          type: 'button', class: 'day-b' + (settings.rest.includes(d) ? '' : ' on'), 'aria-pressed': String(!settings.rest.includes(d)), 'aria-label': name,
          onclick: () => { const rest = toggle(settings.rest, d); if (rest.length < 7) set({ rest }); },
        }, l)))),
      field('Nouvelles cartes par jour', select(settings.newPerDay, [[0, 'Automatique (' + study.newPerDay + ' en ce moment)'], [5, '5'], [10, '10'], [15, '15'], [20, '20'], [25, '25'], [30, '30'], [40, '40'], [60, '60']], (v) => set({ newPerDay: Number(v) }))),
      field('Cas et sujets blancs par semaine', select(settings.practice, [[1, '1'], [2, '2 (conseillé)'], [3, '3']], (v) => set({ practice: Number(v) }))),
      h('p', { class: 'muted small' }, 'Pendant l\'apprentissage. Les épreuves sont faites de cas pratiques : c\'est l\'entraînement qui rapporte le plus.'),
      field('Mémorisation visée', select(settings.retention, RETENTION, (v) => set({ retention: Number(v) }))),
      h('p', { class: 'muted small' }, 'Une carte revient quand ta probabilité de t\'en souvenir tombe à ce niveau. Plus tu vises haut, plus il y a de révisions.'),
      field('Rappel quotidien (agenda)', h('input', { type: 'time', value: settings.hour || '18:30', onchange: (e) => set({ hour: e.target.value || '18:30' }) })),
      h('p', { class: 'muted small' }, 'Utilisé quand tu exportes ton plan vers ton agenda depuis « Mon plan ».')),

    h('div', { class: 'panel' },
      h('h2', null, 'Mes UE'),
      cat.ueKeys.map((u) => h('label', { class: 'check' }, h('input', { type: 'checkbox', checked: ues.map(String).includes(u), onchange: () => {
        const next = toggle(ues.map(String), u);
        if (next.length) set({ ues: next.length === cat.ueKeys.length ? null : next }); else ctx.reroute();
      } }), cat.ueLabel(u))),
      h('p', null, h('a', { class: 'btn block', href: hrefs.exams() }, '🎓 Dates et format des épreuves'))),

    backup(ctx),
    flags(ctx),

    h('div', { class: 'panel' },
      h('h2', null, 'Repartir de zéro'),
      h('p', { class: 'muted small' }, 'Efface la progression. Tes cartes personnelles, tes réglages et tes dates sont conservés.'),
      h('button', { class: 'btn block danger', type: 'button', onclick: () => {
        if (!confirm('Effacer toute ta progression ? Exporte d\'abord une sauvegarde si tu hésites.')) return;
        store.resetProgress();
        store.setSettings({ start: today(ctx.now()) });
        ctx.reroute();
      } }, 'Réinitialiser la progression')),
    h('p', { class: 'muted small center' }, 'Aucune donnée ne quitte ton appareil : tout est enregistré dans ce navigateur.' + (state.settings.start ? ' Plan commencé le ' + frDay(state.settings.start) + '.' : ''))));
  return {};
}

function field(label, control) { return h('label', { class: 'field' }, h('span', { class: 'label' }, label), control); }

function select(value, options, onpick) {
  const el = h('select', { onchange: () => onpick(el.value) }, options.map(([v, l]) => h('option', { value: v, selected: Number(v) === Number(value) }, l)));
  return el;
}

function backup(ctx) {
  const { store, state } = ctx;
  const name = () => 'revision-dcg-' + today(ctx.now()) + '.json';
  const stamp = () => { state.backupAt = today(ctx.now()); store.save(); };
  const input = h('input', { type: 'file', accept: 'application/json,.json', hidden: true });
  input.addEventListener('change', () => {
    const f = input.files[0];
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const d = JSON.parse(r.result);
        if (!isValidBackup(d)) throw new Error('format');
        const n = Object.keys(d.progress || {}).length;
        if (!confirm('Remplacer ta progression actuelle par ce fichier (' + n + ' cartes suivies) ?')) return;
        store.replace(d);
        ctx.reroute();
      } catch (e) { alert('Ce fichier n\'est pas une sauvegarde de l\'application.'); }
    };
    r.readAsText(f);
  });
  return h('div', { class: 'panel' },
    h('h2', null, 'Sauvegarde'),
    store.failed ? notice('⚠️ L\'enregistrement automatique ne fonctionne pas', 'Le navigateur refuse d\'enregistrer (navigation privée ou mémoire pleine). Exporte une sauvegarde maintenant.', { tone: 'bad' }) : null,
    h('p', { class: 'muted small' }, 'Ta progression vit dans ce navigateur. Garde une copie, par exemple dans tes fichiers ou par mail : elle sert aussi à passer du téléphone à l\'ordinateur.' + (state.backupAt ? ' Dernière copie : ' + frDay(state.backupAt) + '.' : '')),
    h('div', { class: 'stack' },
      h('button', { class: 'btn primary block', type: 'button', onclick: async () => {
        stamp();
        const text = JSON.stringify(state);
        if (await share(name(), text, 'application/json') === false) download(name(), text, 'application/json');
        ctx.reroute();
      } }, '💾 Enregistrer une copie'),
      h('button', { class: 'btn block', type: 'button', onclick: () => input.click() }, 'Restaurer une copie'), input));
}

// Éléments signalés comme faux : la liste se copie pour demander une correction.
function flags(ctx) {
  const { state, cat } = ctx;
  const ids = Object.keys(state.flags);
  if (!ids.length) return null;
  const text = ids.map((id) => id + ' : ' + state.flags[id]).join('\n');
  return h('div', { class: 'panel' },
    h('h2', null, 'Erreurs signalées (' + ids.length + ')'),
    h('div', { class: 'card-list' }, ids.map((id) => {
      const c = cat.allCards.find((x) => x.id === id) || cat.qcm.find((x) => x.id === id);
      return h('div', { class: 'row' }, h('div', { class: 'row-main' }, h('div', { class: 'flash-ue' }, id), c ? h('div', { class: 'clamp' }, c.q) : null, h('strong', null, state.flags[id])));
    })),
    h('button', { class: 'btn block', type: 'button', onclick: (e) => { navigator.clipboard.writeText(text).then(() => { e.target.textContent = 'Copié ✓'; }, () => { prompt('Copie ce texte :', text); }); } }, 'Copier la liste'));
}
