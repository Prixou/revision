// Lecteur vocal : lit une suite de passages avec la voix du téléphone. Une pause reprend au début du passage en cours.
import { h } from './dom.js';
import { minutesLabel } from './components.js';
import { speechMinutes } from '../core/speech.js';

const RATES = [1, 1.25, 1.5, 0.8];
const RESTART = 80; // ms : une phrase relancée juste après une coupure est parfois perdue
let rate = RATES[0]; // gardée d'un cours à l'autre

function frenchVoice(synth) {
  const list = synth.getVoices().filter((v) => /^fr/i.test(v.lang));
  return list.find((v) => v.localService && /fr[-_]FR/i.test(v.lang)) || list[0] || null;
}

// `parts` : [{ at, text }] ; `onPart(at)` : bloc en cours de lecture, puis null à la fin.
// Renvoie { node, stop }, ou null si le navigateur ne sait pas parler.
export function speechPlayer(parts, onPart) {
  const synth = window.speechSynthesis;
  if (!synth || !parts.length) return null;
  let index = 0, playing = false, utterance = null, lock = null, timer = 0;

  const main = h('button', { class: 'btn grow', type: 'button', onclick: () => (playing ? pause() : play()) });
  const speed = h('button', { class: 'btn', type: 'button', onclick: nextRate });
  const quit = h('button', { class: 'btn', type: 'button', 'aria-label': 'Arrêter la lecture', onclick: stop }, '⏹');
  const status = h('p', { class: 'muted small', role: 'status' });
  const node = h('div', { class: 'player' }, h('div', { class: 'player-row' }, main, speed, quit), status);

  function paint(message = '') {
    main.textContent = playing ? '⏸ Pause' : index ? '▶ Reprendre' : '🔊 Écouter le cours (' + minutesLabel(speechMinutes(parts) / rate) + ')';
    speed.textContent = '× ' + String(rate).replace('.', ',');
    speed.setAttribute('aria-label', 'Vitesse de lecture : ' + String(rate).replace('.', ','));
    node.classList.toggle('on', playing || index > 0); // reste visible pendant la lecture
    quit.hidden = !playing && !index;
    status.textContent = message;
    status.hidden = !message;
  }

  // Un seul passage est confié à la voix à la fois : la pause et la vitesse agissent tout de suite.
  function speak() {
    const u = new SpeechSynthesisUtterance(parts[index].text);
    const voice = frenchVoice(synth);
    if (voice) u.voice = voice;
    u.lang = 'fr-FR';
    u.rate = rate;
    u.onend = () => { if (u !== utterance) return; index++; if (index < parts.length) speak(); else stop(); };
    u.onerror = () => { if (u !== utterance) return; pause(); paint('La voix s\'est arrêtée. Vérifie qu\'une voix française est installée sur ton appareil.'); };
    utterance = u;
    onPart(parts[index].at);
    synth.speak(u);
  }

  function silence() {
    clearTimeout(timer);
    utterance = null;
    if (synth.speaking || synth.pending) synth.cancel();
  }

  // Garde l'écran allumé pendant la lecture, quand le navigateur le permet.
  async function keepAwake(on) {
    try {
      if (on && navigator.wakeLock) { lock = await navigator.wakeLock.request('screen'); if (!playing) keepAwake(false); }
      else if (!on && lock) { const l = lock; lock = null; await l.release(); }
    } catch (e) { /* facultatif */ }
  }

  function play() { playing = true; silence(); speak(); keepAwake(true); paint(); }
  function pause() { playing = false; silence(); keepAwake(false); paint(); }
  function stop() { index = 0; pause(); onPart(null); }
  function nextRate() { rate = RATES[(RATES.indexOf(rate) + 1) % RATES.length]; if (playing) { silence(); timer = setTimeout(speak, RESTART); } paint(); }

  paint();
  return { node, stop };
}
