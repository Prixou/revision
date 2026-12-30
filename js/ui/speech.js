// Lecteur d'un cours : la voix enregistrée si elle est disponible, sinon celle du téléphone. Une pause reprend au même endroit.
import { h } from './dom.js';
import { minutesLabel } from './components.js';
import { speechMinutes } from '../core/speech.js';
import { loadRecording } from './recordings.js';
import { fileVoice } from './voice-file.js';
import { phoneVoice } from './voice-phone.js';

const RATES = [1, 1.25, 1.5, 0.8, 0.9];
let autoplay = false; // le cours précédent vient de finir, et l'on enchaîne

const clock = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

// `parts` : passages pour la voix du téléphone ; `track` : enregistrement, ou null ; `onPart(at)` : bloc lu, puis null à la fin ;
// `next` : cours suivant { title, track, open() }, ou null ; `store` : retient la vitesse et l'enchaînement.
// Renvoie { node, stop }, ou null si le navigateur ne sait rien lire.
export function speechPlayer({ store, parts, track, title, onPart, next }) {
  let { listenRate: rate, listenChain: chain } = store.settings;
  let playing = false, started = false, waiting = false;
  const follows = autoplay;
  autoplay = false;
  const on = {
    part: onPart,
    wait() { waiting = true; paint('Chargement…'); },
    state(now) { playing = now; started = started || now; waiting = false; paint(); },
    time(t) { if (!bar.matches(':active')) bar.value = t; times.textContent = clock(t) + ' / ' + clock(voice.seconds); },
    end() { stop(); if (chain && next) { autoplay = true; next.open(); } },
    // L'enregistrement n'est pas joignable : la voix du téléphone prend le relais.
    fail(message) {
      if (message || !phone || voice === phone) { waiting = false; playing = false; paint(message || 'Il faut une connexion pour écouter ce cours la première fois.'); return; }
      voice.close();
      voice = phone;
      voice.play(rate);
      paint('Enregistrement injoignable : la voix du téléphone prend le relais.');
    },
  };
  const phone = phoneVoice(parts, on);
  let voice = fileVoice(track, title, on) || phone;
  if (!voice) return null;
  const why = voice.seconds ? '' : (track ? 'Ce navigateur ne sait pas lire l\'enregistrement' : 'Ce cours n\'est pas encore enregistré') + ' : voix du téléphone.';

  const main = h('button', { class: 'btn grow', type: 'button', onclick: toggle });
  const speed = h('button', { class: 'btn', type: 'button', onclick: nextRate });
  const quit = h('button', { class: 'btn', type: 'button', 'aria-label': 'Arrêter la lecture', onclick: stop }, '⏹');
  const bar = h('input', { type: 'range', min: 0, max: Math.round(voice.seconds || 0), step: 1, value: 0, 'aria-label': 'Position dans le cours', oninput: () => voice.seek(Number(bar.value)) });
  const times = h('span', { class: 'muted small times' });
  const seekRow = h('div', { class: 'player-row seek' }, h('button', { class: 'btn small', type: 'button', 'aria-label': 'Reculer de 15 secondes', onclick: () => voice.back() }, '−15 s'), bar, times);
  const chainBox = h('input', { type: 'checkbox', checked: chain, onchange: () => { chain = chainBox.checked; store.setSettings({ listenChain: chain }); prepareNext(); } });
  const chainRow = next ? h('label', { class: 'small chain' }, chainBox, ' Enchaîner avec : ' + next.title) : null;
  const status = h('p', { class: 'muted small', role: 'status' });
  const node = h('div', { class: 'player' }, h('div', { class: 'player-row' }, main, speed, quit), seekRow, chainRow, status);

  function paint(message = started ? '' : why) {
    const minutes = voice.seconds ? Math.max(1, Math.round(voice.seconds / 60 / rate)) : speechMinutes(parts) / rate;
    main.textContent = playing ? '⏸ Pause' : started ? '▶ Reprendre' : '🎧 Écouter le cours (' + minutesLabel(minutes) + ')';
    main.disabled = waiting;
    speed.textContent = '× ' + String(rate).replace('.', ',');
    speed.setAttribute('aria-label', 'Vitesse de lecture : ' + String(rate).replace('.', ','));
    node.classList.toggle('on', started); // reste visible pendant la lecture
    quit.hidden = !started;
    seekRow.hidden = !started || !voice.seconds;
    if (chainRow) chainRow.hidden = !started;
    status.textContent = message;
    status.hidden = !message;
  }
  function toggle() { if (playing) voice.pause(); else { voice.play(rate); prepareNext(); } }
  function stop() { voice.stop(); playing = started = waiting = false; onPart(null); paint(); }
  function nextRate() { rate = RATES[(RATES.indexOf(rate) + 1) % RATES.length]; store.setSettings({ listenRate: rate }); voice.setRate(rate); paint(); }
  // Le cours suivant est chargé d'avance : l'enchaînement marche écran éteint, même si le réseau faiblit.
  function prepareNext() { if (chain && next && next.track && voice.seconds) loadRecording(next.track.f).catch(() => { /* il sera demandé plus tard */ }); }

  paint();
  if (follows) Promise.resolve().then(toggle); // une fois la page affichée
  return { node, stop: () => { stop(); if (voice.close) voice.close(); } };
}
