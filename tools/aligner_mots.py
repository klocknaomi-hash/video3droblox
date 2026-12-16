"""Cale les mots du script sur la voix (faster-whisper) -> words.json [{w, line, s, e}].

  python3 -I tools/aligner_mots.py <SCRIPT.md> <voix.wav> <sortie words.json>

Le script garde SON orthographe ; Whisper ne donne que les temps. Les mots que Whisper
entend autrement (« 10 » pour « dix ») ou rate prennent le temps entre leurs voisins.
Lignes du script : les lignes numérotées « 12. texte » de SCRIPT.md.
"""
import json, re, subprocess, sys, unicodedata
from difflib import SequenceMatcher
import numpy as np

NUM = {'1': 'un', '4': 'quatre', '10': 'dix', '15': 'quinze', '16': 'seize', '30': 'trente', '100': 'cent',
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
    segs, _ = WhisperModel('small', device='cpu', compute_type='int8').transcribe(a, language='fr', word_timestamps=True)
    hw = []
    for s in segs:
        for w in s.words:
            parts = NUM.get(norm(w.word), norm(w.word)).split()
            d = (w.end - w.start) / len(parts)
            for k, p in enumerate(parts): hw.append((norm(p), w.start + k * d, w.start + (k + 1) * d))
    return hw, len(a) / 16000

def main(script, wav, outp):
    S = script_words(script); H, dur = heard(wav)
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
    for x, t in zip(S, T): x['s'], x['e'] = round(t[0], 3), round(t[1], 3)
    json.dump(S, open(outp, 'w'), ensure_ascii=False, indent=0)
    print(f'{len(S)} mots, {missing} interpolés, voix {dur:.2f} s')

if __name__ == '__main__':
    main(*sys.argv[1:4])
