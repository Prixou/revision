// Voix enregistrée : un fichier par cours. La lecture continue écran éteint et se commande depuis l'écran verrouillé.
import { canPlay, loadRecording } from './recordings.js';

const STEP = 15; // secondes, pour les boutons « reculer » et « avancer »
let audio = null; // un seul lecteur pour toute l'application : le navigateur l'autorise au premier appui

// `track` : { f : fichier, t : durée, m : [[seconde, bloc], …] }. `on` : voir voice-phone.js, avec en plus time(seconde) et wait().
export function fileVoice(track, title, on) {
  if (!track || !canPlay()) return null;
  let url = '', rate = 1, block = null, closed = false;

  function follow() {
    const t = audio.currentTime;
    const mark = track.m.filter((m) => m[0] <= t + 0.05).pop();
    if (mark && mark[1] !== block) { block = mark[1]; on.part(block); }
    on.time(t);
  }
  function listen() {
    audio.onplay = () => on.state(true);
    audio.onpause = () => { if (!audio.ended) on.state(false); };
    audio.ontimeupdate = follow;
    audio.onended = () => on.end();
    audio.onerror = () => { if (url) on.fail(); };
  }
  function lockScreen() {
    const session = navigator.mediaSession;
    if (!session || !window.MediaMetadata) return;
    session.metadata = new MediaMetadata({ title, artist: 'Révision DCG', artwork: [{ src: 'icon-512.png', sizes: '512x512', type: 'image/png' }] });
    const set = (action, fn) => { try { session.setActionHandler(action, fn); } catch (e) { /* commande inconnue du navigateur */ } };
    set('seekbackward', () => seek(audio.currentTime - STEP));
    set('seekforward', () => seek(audio.currentTime + STEP));
  }

  async function play(speed) {
    rate = speed;
    if (!url) {
      audio = audio || new Audio();
      audio.load(); // pendant l'appui : l'iPhone n'autorise la suite qu'à cette condition
      on.wait();
      let sound;
      try { sound = await loadRecording(track.f); } catch (e) { if (!closed) on.fail(); return; }
      if (closed) return;
      url = URL.createObjectURL(sound);
      listen();
      audio.src = url;
      lockScreen();
    }
    audio.defaultPlaybackRate = audio.playbackRate = rate;
    try { await audio.play(); } catch (e) { if (!closed && e.name !== 'AbortError') on.fail(); }
  }
  function seek(t) {
    if (!url) return;
    audio.currentTime = Math.max(0, Math.min(track.t - 0.2, t));
    follow();
  }
  // Libère le fichier : un autre cours pourra se servir du lecteur.
  function stop() {
    block = null;
    if (!url) return;
    audio.onplay = audio.onpause = audio.ontimeupdate = audio.onended = audio.onerror = null;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    URL.revokeObjectURL(url);
    url = '';
    if (navigator.mediaSession) navigator.mediaSession.metadata = null;
  }
  return {
    seconds: track.t, step: STEP, play, seek, stop,
    pause() { if (url) audio.pause(); },
    back() { if (url) seek(audio.currentTime - STEP); },
    setRate(speed) { rate = speed; if (url) audio.playbackRate = speed; },
    close() { closed = true; stop(); },
  };
}
