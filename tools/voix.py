#!/usr/bin/env python3
"""Enregistre les cours avec une voix de synthèse naturelle : Pocket TTS, du laboratoire français Kyutai.

Installation (une fois), dans un dossier hors du dépôt ; il faut aussi Node et ffmpeg :
    python3 -m venv ~/voix && ~/voix/bin/pip install pocket-tts
Utilisation :
    ~/voix/bin/python tools/voix.py              cours nouveaux ou modifiés
    ~/voix/bin/python tools/voix.py --ue 4       une seule UE
    ~/voix/bin/python tools/voix.py --id l4-019  un seul cours, même s'il n'a pas changé
    ~/voix/bin/python tools/voix.py --tout       tout refaire, par exemple avec une autre voix

Chaque cours donne audio/<id>.<empreinte du son>.webm et une ligne de data/audio.json :
    { id, k : empreinte du texte, f : fichier, s : octets, t : secondes, m : [[début en secondes, bloc lu], …] }
Lance ensuite « node tools/build.js ».
"""
import argparse
import hashlib
import json
import multiprocessing
import os
import subprocess
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
AUDIO, INDEX = ROOT / 'audio', ROOT / 'data' / 'audio.json'
RATE = 24000                               # échantillons par seconde
PAUSE = {'phrase': 0.22, 'ligne': 0.38, 'bloc': 0.7}   # silences, en secondes
CHARS_PER_SECOND = 15.5                    # débit moyen de la voix : repère les phrases ratées
LEVEL = 0.09                               # volume moyen visé, le même pour toutes les phrases
TRIES = 4


class Speaker:
    """Une voix chargée en mémoire."""

    def __init__(self, language, voice):
        import torch
        from pocket_tts import TTSModel
        torch.set_num_threads(1)           # le parallélisme se fait par cours
        self.torch = torch
        self.model = TTSModel.load_model(language=language, quantize=True)
        self.state = self.model.get_state_for_audio_prompt(voice)

    def say(self, text, seed):
        self.torch.manual_seed(seed)
        return self.model.generate_audio(self.state, text).numpy()


def trim(sound, floor=0.006, margin=0.04):
    """Retire les silences du début et de la fin."""
    loud = np.flatnonzero(np.abs(sound) > floor)
    if not len(loud):
        return sound[:0]
    keep = int(margin * RATE)
    return sound[max(0, loud[0] - keep):loud[-1] + keep]


def level(sound):
    """Même volume d'une phrase à l'autre, sans saturer."""
    voiced = sound[np.abs(sound) > 0.01]
    if not len(voiced):
        return sound
    gain = np.clip(LEVEL / np.sqrt(np.mean(voiced ** 2)), 0.4, 3)
    return sound * min(gain, 0.97 / np.max(np.abs(sound)))


def take(speaker, text):
    """La meilleure prise : on recommence quand la durée est anormale (mots sautés ou répétés)."""
    expected, best = len(text) / CHARS_PER_SECOND + 0.25, None
    for seed in range(TRIES):
        sound = trim(speaker.say(text, seed))
        gap = abs(np.log(max(len(sound) / RATE, 0.01) / expected))
        if best is None or gap < best[0]:
            best = (gap, sound)
        if gap < 0.45:
            break
    return level(best[1])


def record(speaker, lesson):
    """Son complet d'un cours et repères de lecture."""
    parts, marks, length, previous = [], [], 0, None

    def add(sound):
        nonlocal length
        parts.append(sound)
        length += len(sound)

    for line in lesson['lines']:
        if previous is not None:
            add(np.zeros(int(PAUSE['ligne' if line['at'] == previous else 'bloc'] * RATE), np.float32))
        if line['at'] != previous:
            marks.append([round(length / RATE, 1), line['at']])
        previous = line['at']
        for i, text in enumerate(line['phrases']):
            if i:
                add(np.zeros(int(PAUSE['phrase'] * RATE), np.float32))
            add(take(speaker, text))
    return np.concatenate(parts), marks


def encode(sound):
    """WebM / Opus à 24 kbit/s : léger, et lisible par Android, iPhone et ordinateur."""
    command = ['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', 'pipe:0', '-map_metadata', '-1', '-fflags', '+bitexact',
               '-c:a', 'libopus', '-b:a', '24k', '-application', 'voip', '-frame_duration', '60', '-f', 'webm']
    draft = AUDIO / f'brouillon-{os.getpid()}.webm'
    subprocess.run(command + ['-y', str(draft)], input=sound.astype('<f4').tobytes(), check=True)
    return draft


speaker = None                             # une voix par processus


def start(language, voice):
    global speaker
    speaker = Speaker(language, voice)


def work(lesson):
    sound, marks = record(speaker, lesson)
    draft = encode(sound)
    data = draft.read_bytes()
    name = f"{lesson['id']}.{hashlib.sha1(data).hexdigest()[:8]}.webm"
    draft.replace(AUDIO / name)
    return {'id': lesson['id'], 'k': lesson['k'], 'f': name, 's': len(data), 't': round(len(sound) / RATE, 1), 'm': marks}


def save(index, order):
    rows = [index[i] for i in order if i in index]
    INDEX.write_text('[\n' + ',\n'.join('  ' + json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in rows) + '\n]\n', encoding='utf8')
    for file in AUDIO.glob('*.webm'):      # enregistrements remplacés
        if not file.name.startswith('brouillon-') and file.name not in {r['f'] for r in rows}:
            file.unlink()


def main():
    options = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    options.add_argument('--ue', type=int)
    options.add_argument('--id', nargs='+', default=[])
    options.add_argument('--tout', action='store_true')
    options.add_argument('--voix', default='estelle')
    options.add_argument('--langue', default='french_24l', help='modèle de Pocket TTS ; « french » est plus rapide, un peu moins naturel')
    options.add_argument('--processus', type=int, default=max(1, (os.cpu_count() or 2) // 2))
    o = options.parse_args()

    lessons = json.loads(subprocess.run(['node', str(ROOT / 'tools' / 'voix-textes.js')], capture_output=True, check=True).stdout)
    order = [x['id'] for x in lessons]
    index = {r['id']: r for r in json.loads(INDEX.read_text(encoding='utf8'))} if INDEX.exists() else {}
    index = {i: r for i, r in index.items() if i in order}
    fresh = lambda x: x['id'] in index and index[x['id']]['k'] == x['k'] and (AUDIO / index[x['id']]['f']).exists()
    todo = [x for x in lessons if (x['id'] in o.id if o.id else (o.ue in (None, x['ue']) and (o.tout or not fresh(x))))]
    AUDIO.mkdir(exist_ok=True)
    print(f'{len(todo)} cours à enregistrer', flush=True)
    if todo:
        with multiprocessing.get_context('spawn').Pool(min(o.processus, len(todo)), start, (o.langue, o.voix)) as pool:
            for n, row in enumerate(pool.imap_unordered(work, todo), 1):
                index[row['id']] = row
                save(index, order)
                print(f"{n}/{len(todo)} {row['id']} : {row['t'] / 60:.1f} min, {row['s'] // 1000} ko", flush=True)
    save(index, order)


if __name__ == '__main__':
    main()
