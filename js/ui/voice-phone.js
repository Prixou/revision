// Voix du téléphone (synthèse vocale du navigateur) : sert quand un cours n'a pas d'enregistrement utilisable.
const RESTART = 80; // ms : une phrase relancée juste après une coupure est parfois perdue

// Les voix « naturelles » d'abord, quand le navigateur en propose.
function frenchVoice(synth) {
  const list = synth.getVoices().filter((v) => /^fr/i.test(v.lang));
  const score = (v) => (/natural|neural|premium|enhanced|amélior/i.test(v.name || '') ? 4 : 0) + (/fr[-_]FR/i.test(v.lang) ? 2 : 0) + (v.localService ? 1 : 0);
  return list.sort((a, b) => score(b) - score(a))[0] || null;
}

// `parts` : [{ at, text }]. `on` : { state(lecture en cours ?), part(bloc), end(), fail(message) }.
export function phoneVoice(parts, on) {
  const synth = window.speechSynthesis;
  if (!synth || !parts.length) return null;
  let index = 0, rate = 1, playing = false, utterance = null, lock = null, timer = 0;

  // Un seul passage est confié à la voix à la fois : la pause et la vitesse agissent tout de suite.
  function speak() {
    const u = new SpeechSynthesisUtterance(parts[index].text);
    const voice = frenchVoice(synth);
    if (voice) u.voice = voice;
    u.lang = 'fr-FR';
    u.rate = rate;
    u.onend = () => { if (u !== utterance) return; index++; if (index < parts.length) speak(); else on.end(); };
    u.onerror = () => { if (u !== utterance) return; pause(); on.fail('La voix s\'est arrêtée. Vérifie qu\'une voix française est installée sur ton appareil.'); };
    utterance = u;
    on.part(parts[index].at);
    synth.speak(u);
  }
  function silence() {
    clearTimeout(timer);
    utterance = null;
    if (synth.speaking || synth.pending) synth.cancel();
  }
  // Garde l'écran allumé : cette voix s'arrête avec lui.
  async function keepAwake(want) {
    try {
      if (want && navigator.wakeLock) { lock = await navigator.wakeLock.request('screen'); if (!playing) keepAwake(false); }
      else if (!want && lock) { const l = lock; lock = null; await l.release(); }
    } catch (e) { /* facultatif */ }
  }

  // Reprend la lecture au passage numéro `i`.
  function restart(i) {
    index = i;
    if (!playing) return;
    silence();
    timer = setTimeout(speak, RESTART);
  }
  const firstOf = (at) => parts.findIndex((p) => p.at === at);
  function goTo(at) { if (firstOf(at) >= 0) restart(firstOf(at)); }
  function next() {
    const i = parts.findIndex((p, n) => n > index && p.at !== parts[index].at);
    if (i >= 0) restart(i);
  }

  function play(speed) { rate = speed; playing = true; silence(); speak(); keepAwake(true); on.state(true); }
  function pause() { playing = false; silence(); keepAwake(false); on.state(false); }
  return {
    play, pause, goTo, next,
    stop() { index = 0; if (playing) pause(); else silence(); },
    setRate(speed) { rate = speed; restart(index); },
  };
}
