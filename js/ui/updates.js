// Service worker : ouverture immédiate et hors ligne (voir sw.js), et annonce d'une nouvelle version.
// La page n'est jamais rechargée toute seule : un quiz ou un sujet blanc est peut-être en cours.
import { h } from './dom.js';

// Sur un serveur local, le cache masquerait les fichiers modifiés : il faut le demander avec « ?sw ».
const enabled = () => 'serviceWorker' in navigator && (location.protocol === 'https:' || new URLSearchParams(location.search).has('sw'));

function announce() {
  if (document.querySelector('.update-bar')) return;
  document.body.append(h('div', { class: 'update-bar', role: 'status' }, h('span', null, 'Une nouvelle version est prête.'),
    h('button', { class: 'btn small', type: 'button', onclick: () => location.reload() }, 'Recharger')));
}

export function watchUpdates() {
  if (!enabled()) return;
  const sw = navigator.serviceWorker;
  const firstVisit = !sw.controller;
  sw.addEventListener('controllerchange', () => { if (!firstVisit) announce(); });
  sw.register('sw.js').then((reg) => {
    // Une application installée peut rester ouverte plusieurs jours : on vérifie à chaque retour à l'écran.
    document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => { /* hors ligne */ }); });
  }).catch(() => { /* le mode hors ligne est facultatif */ });
}
