// Enregistrements des cours (audio/*.webm) : gardés sur l'appareil dès la première écoute, ou d'avance pour toute une UE.
import { h } from './dom.js';
import { minutesLabel, plural } from './components.js';

const CACHE = 'dcg-audio'; // même nom dans sw.js, qui ne l'efface jamais
const TYPE = 'audio/webm';
const urlOf = (file) => 'audio/' + file;
const megabytes = (tracks) => Math.max(1, Math.round(tracks.reduce((n, x) => n + x.s, 0) / 1e6)) + ' Mo';

let playable = null;
export function canPlay() {
  if (playable == null) playable = !!document.createElement('audio').canPlayType(TYPE + '; codecs=opus');
  return playable;
}

// Son d'un cours : celui de l'appareil s'il y est, sinon celui du site, gardé au passage.
export async function loadRecording(file) {
  const cache = window.caches ? await caches.open(CACHE).catch(() => null) : null;
  let res = cache && await cache.match(urlOf(file));
  if (!res) {
    res = await fetch(urlOf(file));
    if (!res.ok) throw new Error(urlOf(file) + ' : ' + res.status);
    if (cache) await cache.put(urlOf(file), res.clone()).catch(() => { /* plus de place : on écoute quand même */ });
  }
  return new Blob([await res.arrayBuffer()], { type: TYPE });
}

// Fichiers présents sur l'appareil. Ceux qui ne servent plus (cours modifié) sont effacés au passage.
async function savedFiles(current) {
  const cache = await caches.open(CACHE);
  const names = (await cache.keys()).map((r) => r.url.split('/').pop());
  await Promise.all(names.filter((n) => !current.has(n)).map((n) => cache.delete(urlOf(n))));
  return new Set(names.filter((n) => current.has(n)));
}

// Ligne d'une page d'UE. `lessons` : cours enregistrés ; `essential` : l'essentiel de l'UE, ou null ; `all` : tout ce qui est enregistré.
export function offlineAudio(lessons, essential, all) {
  const tracks = lessons.concat(essential || []);
  if (!lessons.length || !canPlay() || !window.caches) return null;
  const current = new Set(all.map((x) => x.f));
  const time = minutesLabel(Math.round(lessons.reduce((n, x) => n + x.t, 0) / 60));
  const text = h('div', { class: 'grow', role: 'status' });
  const button = h('button', { class: 'btn small', type: 'button', onclick: () => act() });
  const box = h('div', { class: 'notice audio-offline' }, text, button);
  let act = () => { /* défini par paint() */ }, running = false;

  async function paint(problem = '') {
    const saved = await savedFiles(current);
    const missing = tracks.filter((x) => !saved.has(x.f));
    text.textContent = problem || '🎧 ' + plural(lessons.length, 'cours', 'cours') + ' à écouter (' + time + ')' + (missing.length ? '' : ', gardés sur ton appareil');
    button.textContent = missing.length ? 'Garder hors ligne (' + megabytes(missing) + ')' : 'Retirer (' + megabytes(tracks) + ')';
    act = missing.length ? () => download(missing) : remove;
  }
  async function download(missing) {
    running = true;
    button.textContent = 'Arrêter';
    act = () => { running = false; };
    let done = 0, problem = '';
    for (const x of missing) {
      if (!running) break;
      text.textContent = '🎧 Téléchargement : ' + done + ' sur ' + missing.length;
      try { await loadRecording(x.f); done++; } catch (e) { problem = 'Téléchargement interrompu : vérifie ta connexion.'; break; }
    }
    running = false;
    paint(problem);
  }
  async function remove() {
    const cache = await caches.open(CACHE);
    await Promise.all(tracks.map((x) => cache.delete(urlOf(x.f))));
    paint();
  }

  paint().catch(() => box.remove()); // stockage refusé par le navigateur
  return box;
}
