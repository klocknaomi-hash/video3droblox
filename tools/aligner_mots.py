"""Cale les mots du script sur la voix (faster-whisper) -> words.json [{w, line, s, e}].

  python3 -I tools/aligner_mots.py <SCRIPT.md> <voix.wav> <sortie words.json>

Le script garde SON orthographe ; Whisper ne donne que les temps. Les mots que Whisper
entend autrement (« 10 » pour « dix ») ou rate prennent le temps entre leurs voisins.
Lignes du script : les lignes numérotées « 12. texte » de SCRIPT.md.
"""
import os
import json, re, subprocess, sys, unicodedata
from difflib import SequenceMatcher
import numpy as np

NUM = {'1': 'un', '4': 'quatre', '6': 'six', '18': 'dix huit', '10': 'dix', '15': 'quinze', '16': 'seize', '30': 'trente', '100': 'cent',
       '200': 'deux cents', 'cm': 'centimetres', 'm': 'metres'}

def norm(w):
    w = unicodedata.normalize('NFD', w.lower())
    w = ''.join(c for c in w if unicodedata.category(c) != 'Mn')
    return re.sub(r"[^a-z0-9]+", '', w)

def script_words(path):
    out = []
    for line in open(path, encoding='utf-8'):
        m = re.match(r'^(\d+)\.\s+(.*)$', line.strip())
        if not m: continue
        txt = re.sub(r'\*\([^)]*\)\*', '', m.group(2))          # retire « *(indice 1)* »
        txt = txt.replace('’', "'")
        for tok in re.findall(r"[\wÀ-ÿ]+(?:'[\wÀ-ÿ]+)?[?!.,…:]*|«|»", txt):
            if tok in '«»': continue
            out.append({'w': tok, 'line': int(m.group(1))})
    return out

def heard(wav):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', wav, '-f', 's16le', '-ac', '1', '-ar', '16000', '-'],
                         capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    from faster_whisper import WhisperModel
    segs, _ = WhisperModel(os.environ.get('WHISPER_MODEL', 'medium'), device='cpu', compute_type='int8').transcribe(a, language='fr', word_timestamps=True)
    hw = []
    for s in segs:
        for w in s.words:
            parts = NUM.get(norm(w.word), norm(w.word)).split()
            if not parts: continue
            d = (w.end - w.start) / len(parts)
            for k, p in enumerate(parts): hw.append((norm(p), w.start + k * d, w.start + (k + 1) * d))
    return hw, len(a) / 16000, a

def snap(T, a, sr=16000, hop=160):
    # Recale le début des mots qui suivent un silence sur l'attaque réelle de la voix (énergie par pas de 10 ms).
    n = len(a) // hop
    e = 20 * np.log10(np.sqrt(np.mean(a[:n * hop].reshape(n, hop) ** 2, axis=1)) + 1e-9)
    thr = -45.0  # la voix ElevenLabs a des silences très propres (< -55 dB)
    out = []
    for k, (s0, e0) in enumerate(T):
        i0 = int(s0 * sr / hop)
        lo = max(0, i0 - 25); hi = min(n - 1, i0 + 15)
        # silence juste avant ? on cherche la première trame qui dépasse le seuil dans la fenêtre
        # transition silence → voix la plus proche du début estimé (fenêtre -0,25 s / +0,15 s)
        cands = [i for i in range(lo + 1, hi) if e[i] >= thr and e[i - 1] < thr]
        if cands:
            j = min(cands, key=lambda i: abs(i - i0))
            prev_end = out[-1][1] if out else 0
            s1 = max(prev_end, j * hop / sr)
            out.append((round(s1, 3), max(e0, s1 + 0.05))); continue
        out.append((s0, e0))
    return out

def main(script, wav, outp):
    S = script_words(script); H, dur, audio = heard(wav)
    a = [norm(x['w']) for x in S]; b = [h[0] for h in H]
    T = [None] * len(a)
    for blk in SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        for k in range(blk.size): T[blk.a + k] = (H[blk.b + k][1], H[blk.b + k][2])
    i = 0; missing = 0
    while i < len(a):
        if T[i]: i += 1; continue
        j = i
        while j < len(a) and not T[j]: j += 1
        missing += j - i
        lo = T[i - 1][1] if i else 0.0; hi = T[j][0] if j < len(a) else dur
        if hi <= lo: hi = lo + 0.08 * (j - i)
        L = [max(1, len(a[k])) for k in range(i, j)]; c = lo
        for k, l in zip(range(i, j), L):
            d = (hi - lo) * l / sum(L); T[k] = (c, c + d * 0.9); c += d
        i = j
    T = snap(T, audio)
    for x, t in zip(S, T): x['s'], x['e'] = round(t[0], 3), round(t[1], 3)
    json.dump(S, open(outp, 'w'), ensure_ascii=False, indent=0)
    print(f'{len(S)} mots, {missing} interpolés, voix {dur:.2f} s')

if __name__ == '__main__':
    main(*sys.argv[1:4])
