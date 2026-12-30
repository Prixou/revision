// Voix enregistrée : un fichier par cours. La lecture continue écran éteint et se commande depuis l'écran verrouillé.
import { canPlay, loadRecording } from './recordings.js';

const STEP = 15; // secondes, pour les boutons « reculer » et « avancer »
let audio = null; // un seul lecteur pour toute l'application : le navigateur l'autorise au premier appui

// `track` : { f : fichier, t : durée, m : [[seconde, passage], …] }. `title(passage)` : titre pour l'écran verrouillé.
// `on` : voir voice-phone.js, avec en plus time(seconde) et wait().
export function fileVoice(track, title, on) {
  if (!track || !canPlay()) return null;
  let url = '', rate = 1, spot = null, closed = false;
  let from = 0; // position demandée avant le chargement

  const markAt = (t) => track.m.filter((m) => m[0] <= t + 0.05).pop() || track.m[0];
  function follow() {
    const at = markAt(audio.currentTime)[1];
    if (at !== spot) { spot = at; on.part(at); nameOnLockScreen(); }
    on.time(audio.currentTime);
  }
  function listen() {
    audio.onloadedmetadata = () => { if (from) audio.currentTime = from; from = 0; };
    audio.onplay = () => on.state(true);
    audio.onpause = () => { if (!audio.ended) on.state(false); };
    audio.ontimeupdate = follow;
    audio.onended = () => on.end();
    audio.onerror = () => { if (url) on.fail(); };
  }
  function nameOnLockScreen() {
    if (!navigator.mediaSession || !window.MediaMetadata) return;
    navigator.mediaSession.metadata = new MediaMetadata({ title: title(spot), artist: 'Révision DCG', artwork: [{ src: 'icon-512.png', sizes: '512x512', type: 'image/png' }] });
  }
  function lockScreen() {
    if (!navigator.mediaSession) return;
    nameOnLockScreen();
    const set = (action, fn) => { try { navigator.mediaSession.setActionHandler(action, fn); } catch (e) { /* commande inconnue du navigateur */ } };
    set('seekbackward', () => seek(audio.currentTime - STEP));
    set('seekforward', () => seek(audio.currentTime + STEP));
    set('previoustrack', () => jump(-1));
    set('nexttrack', () => jump(1));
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
  // Passage suivant (1) ou précédent (-1) ; « précédent » revient d'abord au début du passage en cours.
  function jump(step) {
    if (!url) return;
    const mark = markAt(audio.currentTime), i = track.m.indexOf(mark);
    if (step < 0 && audio.currentTime - mark[0] > 3) seek(mark[0]);
    else if (track.m[i + step]) seek(track.m[i + step][0]);
  }
  function goTo(at) {
    const mark = track.m.find((m) => m[1] === at);
    if (mark && url) seek(mark[0]);
    else if (mark) from = mark[0];
  }
  // Libère le fichier : un autre cours pourra se servir du lecteur.
  function stop() {
    spot = null;
    from = 0;
    if (!url) return;
    audio.onloadedmetadata = audio.onplay = audio.onpause = audio.ontimeupdate = audio.onended = audio.onerror = null;
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    URL.revokeObjectURL(url);
    url = '';
    if (navigator.mediaSession) navigator.mediaSession.metadata = null;
  }
  return {
    seconds: track.t, play, seek, goTo, stop,
    next: () => jump(1),
    pause() { if (url) audio.pause(); },
    back() { if (url) seek(audio.currentTime - STEP); },
    setRate(speed) { rate = speed; if (url) audio.playbackRate = speed; },
    close() { closed = true; stop(); },
  };
}
