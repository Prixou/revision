#!/usr/bin/env python3
"""Enregistre les cours avec une voix de synthèse naturelle : Pocket TTS, du laboratoire français Kyutai.

Chaque phrase est réécoutée par reconnaissance vocale (Parakeet) et refaite si un mot manque ou s'entend mal. Le titre et la fin des
cours servent aussi à « l'essentiel » de l'UE : ces phrases ne sont dites qu'une fois (cache ~/.cache/dcg-voix, ou DCG_VOIX).

Installation (une fois), dans un dossier hors du dépôt ; il faut aussi Node et ffmpeg :
    python3 -m venv ~/voix && ~/voix/bin/pip install pocket-tts "tokenizers<1" onnx-asr
Utilisation :
    ~/voix/bin/python tools/voix.py              cours nouveaux ou modifiés
    ~/voix/bin/python tools/voix.py --ue 4       une seule UE
    ~/voix/bin/python tools/voix.py --id l4-019  un seul cours, redit en entier même s'il n'a pas changé (puis --id e4 pour l'essentiel)
    ~/voix/bin/python tools/voix.py --tout       tout redire, par exemple avec une autre voix

Chaque cours (l4-019) et l'essentiel de chaque UE (e4) donnent audio/<id>.<empreinte du son>.webm et une ligne de data/audio.json :
    { id, k : empreinte du texte, f : fichier, s : octets, t : secondes, m : [[début en secondes, passage lu], …] }
Lance ensuite « node tools/build.js ».
"""
import argparse
import difflib
import hashlib
import json
import multiprocessing
import os
import re
import subprocess
import unicodedata
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
AUDIO, INDEX = ROOT / 'audio', ROOT / 'data' / 'audio.json'
RATE = 24000                               # échantillons par seconde
CACHE = Path(os.environ.get('DCG_VOIX') or Path.home() / '.cache' / 'dcg-voix')
PAUSE = {'phrase': 0.32, 'ligne': 0.55, 'bloc': 0.9, 'chapitre': 1.5}   # silences, en secondes : la voix parle vite, l'oreille a besoin de temps
CHARS_PER_SECOND = 22                      # débit moyen de la voix : repère les phrases coupées ou répétées
LEVEL, KNEE = 0.18, 0.7                    # volume moyen visé pour chaque phrase, et début de l'arrondi des crêtes
TRIES, GOOD, DOUBT = 8, 0.06, 0.2          # prises au plus ; part du texte mal entendue acceptée ; à signaler
LOST = 0.07                                # ce que coûte un mot perdu : sans cela, une longue phrase le cacherait


class Speaker:
    """Une voix chargée en mémoire."""

    def __init__(self, language, voice):
        import torch
        from pocket_tts import TTSModel
        torch.set_num_threads(1)           # le parallélisme se fait par cours
        self.torch = torch
        self.name = f'{language}/{voice}'
        self.model = TTSModel.load_model(language=language, quantize=True)
        self.state = self.model.get_state_for_audio_prompt(voice)

    def say(self, text, seed):
        self.torch.manual_seed(seed)
        return self.model.generate_audio(self.state, text).numpy()


class Listener:
    """Relit une prise et mesure ce qui a été mal dit : 0 si tout s'entend."""

    def __init__(self):
        import onnx_asr
        import onnxruntime
        o = onnxruntime.SessionOptions()
        o.intra_op_num_threads = 1
        self.model = onnx_asr.load_model('nemo-parakeet-tdt-0.6b-v3', quantization='int8', sess_options=o)

    def error(self, sound, text):
        x = np.arange(0, len(sound), RATE / 16000)      # le modèle écoute en 16 kHz
        heard = self.model.recognize(np.interp(x, np.arange(len(sound)), sound).astype(np.float32), sample_rate=16000)
        return gap(text, heard), heard


def letters(text):
    """Texte sans accent, ni espace, ni ponctuation : seul compte ce qui s'entend."""
    return re.sub('[^a-z]', '', unicodedata.normalize('NFD', text.lower().replace('œ', 'oe'))).replace('ii', 'i')


NAMES = dict(zip('ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'a be ce de eu effe ge ache i ji ka elle emme enne o pe ku erre esse te u ve doubleve ixe igrec zede'.split()))
UNITS = 'zero un deux trois quatre cinq six sept huit neuf dix onze douze treize quatorze quinze seize'.split()
TENS = 'x dix vingt trente quarante cinquante soixante soixante quatrevingt quatrevingt'.split()
SYMBOLS = {*UNITS, *TENS, *'vingts cent cents mille million millions milliard milliards euro euros virgule point egale moins kilos'.split()}


def number(n):
    if n < 17:
        return UNITS[n]
    if n < 100:
        ten, unit = divmod(n, 10)
        if ten in (7, 9):
            return TENS[ten] + ('et' if n == 71 else '') + number(10 + unit)
        return TENS[ten] + ('et' if unit == 1 and ten < 8 else '') + (UNITS[unit] if unit else 's' if ten == 8 else '')
    for size, name in ((10 ** 9, 'milliard'), (10 ** 6, 'million'), (1000, 'mille'), (100, 'cent')):
        if n >= size:
            k, rest = divmod(n, size)
            return (number(k) if k > 1 or size > 1000 else '') + name + ('s' if k > 1 and size != 1000 and not rest else '') + (number(rest) if rest else '')


def spoken(heard, wanted):
    """La transcription contient des chiffres et des sigles : on les écrit comme ils se disent, en préférant la lecture attendue."""
    def pick(*ways):
        return ' ' + next((w for w in ways if letters(w) in wanted), ways[0]) + ' '

    def digits(m):
        whole, _, part = re.sub(r'[ \u202f\u00a0]', '', m[0]).partition(',')
        pairs = ''.join(number(int(whole[i:i + 2])) for i in range(0, len(whole), 2))
        ways = [number(int(whole)), pairs, number(int(whole[:2])) + number(int(whole[2:] or 0))]
        if not part:
            return pick(*ways)
        tail = ''.join('zero' for _ in part[:len(part) - len(part.lstrip('0'))]) + (number(int(part)) if int(part) else '')
        return pick(ways[0] + 'virgule' + tail, ways[0] + 'virgule' + ''.join(number(int(part[i:i + 2])) for i in range(0, len(part), 2)))

    heard = re.sub(r'\b1ers?\b', 'premier', heard).replace('%', ' pour cent').replace('€', ' euros')
    heard = re.sub(r'\b[A-Z]{2,}\b', lambda m: pick(''.join(NAMES[c] for c in m[0]), m[0]), heard)
    return re.sub(r'\d{1,3}(?:[ \u202f\u00a0]\d{3})+(?:,\d+)?|\d+(?:,\d+)?', digits, heard)


def gap(text, heard):
    """Écart entre le texte et ce qui est entendu : part des lettres différentes, plus LOST par mot dont un tiers manque."""
    words, wanted = [], ''
    for word in re.findall(r'[\w-]+', text):
        k = letters(word)
        if len(k) > 4 and not all(letters(part) in SYMBOLS for part in word.split('-')):   # la transcription écrit les nombres en chiffres
            words.append((len(wanted), len(wanted) + len(k)))
        wanted += k
    match = difflib.SequenceMatcher(None, wanted, letters(spoken(heard, wanted)), autojunk=False)
    found = np.zeros(len(wanted), bool)
    for a, _, size in match.get_matching_blocks():
        found[a:a + size] = size > 1
    return 1 - match.ratio() + LOST * sum(found[a:b].mean() < 2 / 3 for a, b in words)


def trim(sound, floor=0.006, margin=0.04):
    """Retire les silences du début et de la fin."""
    loud = np.flatnonzero(np.abs(sound) > floor)
    if not len(loud):
        return sound[:0]
    keep = int(margin * RATE)
    cut = sound[max(0, loud[0] - keep):loud[-1] + keep].copy()
    fade = np.linspace(0, 1, min(240, len(cut) // 2))   # 10 ms : pas de claquement
    cut[:len(fade)] *= fade
    cut[len(cut) - len(fade):] *= fade[::-1]
    return cut


def level(sound):
    """Même volume d'une phrase à l'autre, sans saturer."""
    voiced = sound[np.abs(sound) > 0.01]
    if not len(voiced):
        return sound
    sound = sound * np.clip(LEVEL / np.sqrt(np.mean(voiced ** 2)), 0.4, 4)
    over = np.maximum(np.abs(sound) - KNEE, 0) / (0.97 - KNEE)       # les rares crêtes sont arrondies, sans grésiller
    return np.where(over > 0, np.sign(sound) * (KNEE + (0.97 - KNEE) * np.tanh(over)), sound).astype(np.float32)


def shared(speaker, text, notes, again):
    """Phrase commune à un cours et à l'essentiel : celle du cache, ou une nouvelle prise. `again` : la redire même si elle y est."""
    kept = CACHE / (hashlib.sha1(f'{speaker.name} {text}'.encode()).hexdigest() + '.npy')
    if again or not kept.exists():
        sound = np.round(take(speaker, text, notes) * 32767).astype(np.int16)
        draft = CACHE / f'brouillon-{os.getpid()}.npy'
        np.save(draft, sound)
        draft.replace(kept)
    return np.load(kept).astype(np.float32) / 32767


def take(speaker, text, notes):
    """La meilleure prise : on recommence quand la durée est anormale ou que la relecture entend autre chose."""
    expected, best = len(text) / CHARS_PER_SECOND + 0.3, None
    for seed in range(TRIES):
        sound = trim(speaker.say(text, seed))
        if len(sound) < RATE // 10:
            continue
        wrong, heard = listener.error(sound, text) if listener else (0, '')
        score = wrong + max(0, abs(np.log(len(sound) / RATE / expected)) - 0.5)
        if best is None or score < best[0]:
            best = (score, sound, heard)
        if score < GOOD:
            break
    if best[0] > DOUBT:
        notes.append(f'{best[0]:.2f} « {text} » entendu « {best[2]} »')
    return level(best[1])


def record(speaker, lesson, again=False):
    """Son complet d'un cours et repères de lecture."""
    parts, marks, notes, length, previous = [], [], [], 0, None
    change = 'chapitre' if lesson['id'].startswith('e') else 'bloc'

    def add(sound):
        nonlocal length
        parts.append(sound)
        length += len(sound)

    for line in lesson['lines']:
        if previous is not None:
            add(np.zeros(int(PAUSE['ligne' if line['at'] == previous else change] * RATE), np.float32))
        if line['at'] != previous:
            marks.append([round(length / RATE, 1), line['at']])
        previous = line['at']
        for i, text in enumerate(line['phrases']):
            if i:
                add(np.zeros(int(PAUSE['phrase'] * RATE), np.float32))
            add(shared(speaker, text, notes, again) if isinstance(line['at'], str) else take(speaker, text, notes))
    return np.concatenate(parts), marks, notes


def encode(sound):
    """WebM / Opus à 24 kbit/s : léger, et lisible par Android, iPhone et ordinateur."""
    command = ['ffmpeg', '-v', 'error', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', 'pipe:0', '-map_metadata', '-1', '-fflags', '+bitexact',
               '-c:a', 'libopus', '-b:a', '24k', '-application', 'voip', '-frame_duration', '60', '-f', 'webm']
    draft = AUDIO / f'brouillon-{os.getpid()}.webm'
    subprocess.run(command + ['-y', str(draft)], input=sound.astype('<f4').tobytes(), check=True)
    return draft


speaker = listener = None                  # une voix et une oreille par processus


def start(language, voice):
    global speaker, listener
    speaker = Speaker(language, voice)
    try:
        listener = Listener()
    except ImportError:
        print('onnx-asr absent : pas de relecture', flush=True)


def work(lesson):
    sound, marks, notes = record(speaker, lesson, lesson['again'])
    draft = encode(sound)
    data = draft.read_bytes()
    name = f"{lesson['id']}.{hashlib.sha1(data).hexdigest()[:8]}.webm"
    draft.replace(AUDIO / name)
    return {'id': lesson['id'], 'k': lesson['k'], 'f': name, 's': len(data), 't': round(len(sound) / RATE, 1), 'm': marks}, notes


def save(index, order):
    rows = [index[i] for i in order if i in index]
    draft = INDEX.with_suffix('.tmp')
    draft.write_text('[\n' + ',\n'.join('  ' + json.dumps(r, ensure_ascii=False, separators=(',', ':')) for r in rows) + '\n]\n', encoding='utf8')
    draft.replace(INDEX)


def main():
    options = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    options.add_argument('--ue', type=int)
    options.add_argument('--id', nargs='+', default=[])
    options.add_argument('--tout', action='store_true')
    options.add_argument('--max', type=int, help='nombre de cours pour cette fois ; relance ensuite pour continuer')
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
    # Ce qui sert le plus d'abord : l'essentiel, puis le premier cours de chaque UE, le deuxième…
    rank = {x['id']: 0 if x['id'].startswith('e') else 1 + sum(y['ue'] == x['ue'] for y in lessons[:i]) for i, x in enumerate(lessons)}
    todo = sorted(todo, key=lambda x: rank[x['id']])[:o.max]
    for x in todo:
        x['again'] = (o.tout or bool(o.id)) and not x['id'].startswith('e')
    AUDIO.mkdir(exist_ok=True)
    CACHE.mkdir(parents=True, exist_ok=True)
    print(f'{len(todo)} enregistrements à faire', flush=True)
    if todo:
        with multiprocessing.get_context('spawn').Pool(min(o.processus, len(todo)), start, (o.langue, o.voix)) as pool:
            for n, (row, notes) in enumerate(pool.imap_unordered(work, todo), 1):
                old = index.get(row['id'])
                index[row['id']] = row
                save(index, order)
                if old and old['f'] != row['f']:
                    (AUDIO / old['f']).unlink(missing_ok=True)
                print(f"{n}/{len(todo)} {row['id']} : {row['t'] / 60:.1f} min, {row['s'] // 1000} ko", flush=True)
                for note in notes:
                    print('   à réécouter :', note, flush=True)
    save(index, order)
    for file in AUDIO.iterdir():               # restes d'un arrêt, cours supprimés
        if file.name not in {r['f'] for r in index.values()}:
            file.unlink()


if __name__ == '__main__':
    main()
