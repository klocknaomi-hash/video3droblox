"""Voix off à deux voix avec Edge TTS (gratuit), même débit et même volume, temps des mots inclus.

  python3 tools/voix_edge.py <SCRIPT.md> <dossier audio> [syllabes par seconde = 6.4]

Lit le bloc du script entre les deux premières lignes « --- » : « VOIX 1 (…) : » / « VOIX 2 (…) : » puis un paragraphe
par ligne. Ecrit voix.wav (48 kHz mono, -17 LUFS) et words.json [{w, line, s, e}] ; « line » = numéro du paragraphe.
Débit : syllabes / temps parlé (silences exclus), mesuré par voix puis corrigé par le réglage « rate ».
"""
import asyncio, json, os, pathlib, re, subprocess, sys, tempfile
import edge_tts, numpy as np

VOIX = {'1': 'fr-FR-YvesNeural', '2': 'fr-FR-YvetteNeural'}          # 1 = Sacha, 2 = la maîtresse
SR, LUFS = 48000, -17.0
PAUSE, PAUSE_VOIX = 0.32, 0.45                                       # entre paragraphes / au changement de voix
SILENCE, SUSPENSE = 0.34, 0.6                                       # silences max dans une réplique (« … » : suspense)
PROXY = os.environ.get('HTTPS_PROXY') or None

def lire(path):
    bloc, out, v = open(path, encoding='utf-8').read().split('\n---\n')[1], [], None
    for l in map(str.strip, bloc.splitlines()):
        m = re.match(r'^VOIX (\d)\b.*:$', l)
        if m: v = m[1]
        elif l and not l.startswith('*['): out.append((v, l))
    return out

def syllabes(t):
    return sum(max(1, len(re.findall(r'[aeiouyàâäéèêëîïôöùûüœ]+', re.sub(r'(?<=[^aeiouy])e(s|nt)?$', '', w))))
               for w in re.findall(r"[a-zà-ÿœ]+", t.lower()))

async def synth(v, txt, rate, mp3):
    dit = re.sub(r'[«»]', '', txt).replace('’', "'")
    for essai in range(4):
        try:
            mots = []
            with open(mp3, 'wb') as f:
                async for c in edge_tts.Communicate(dit, VOIX[v], rate='%+d%%' % rate, boundary='WordBoundary', proxy=PROXY).stream():
                    if c['type'] == 'audio': f.write(c['data'])
                    elif c['type'] == 'WordBoundary': mots.append((c['text'], c['offset'] / 1e7, c['duration'] / 1e7))
            return mots
        except Exception:
            if essai == 3: raise
            await asyncio.sleep(2 * (essai + 1))

def pcm(f):
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ar', str(SR), '-ac', '1', '-f', 'f32le', '-'],
                                        capture_output=True, check=True).stdout, np.float32).copy()

def niveau(x):
    r = subprocess.run(['ffmpeg', '-hide_banner', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', 'ebur128', '-f', 'null', '-'],
                       input=x.astype(np.float32).tobytes(), capture_output=True).stderr.decode()
    return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1])

def parle(x):
    """Secondes de parole (fenêtres de 20 ms à moins de 35 dB du maximum)."""
    n = SR // 50
    e = np.sqrt((x[:len(x) // n * n].reshape(-1, n) ** 2).mean(1))
    return (e > e.max() * 10 ** (-35 / 20)).sum() / 50

def serrer(x, blancs):
    """Raccourcit les silences internes. blancs(t) -> durée max du silence qui commence à t. Renvoie (audio, fonction temps)."""
    n = SR // 100
    e = np.sqrt((x[:len(x) // n * n].reshape(-1, n) ** 2).mean(1)); calme = e < e.max() * 10 ** (-38 / 20)
    garde, coupes, i = np.ones(len(x), bool), [], 0
    while i < len(calme):
        j = i
        while j < len(calme) and calme[j]: j += 1
        trop = (j - i) / 100 - blancs(i / 100)
        if j > i and i > 0 and j < len(calme) and trop > 0.02:
            m = (i + j) / 200; a, b = m - trop / 2, m + trop / 2
            garde[int(a * SR):int(b * SR)] = False; coupes.append((a, b))
        i = max(j, i + 1)
    return x[garde], lambda t: t - sum(max(0, min(t, b) - a) for a, b in coupes)

async def passe(L, rates, tmp):
    sem = asyncio.Semaphore(4)
    async def un(i, v, t):
        async with sem: return await synth(v, t, rates[v], f'{tmp}/{i}.mp3')
    mots = await asyncio.gather(*[un(i, v, t) for i, (v, t) in enumerate(L)])
    return mots, [pcm(f'{tmp}/{i}.mp3') for i in range(len(L))]

def debits(L, A):
    return {v: sum(syllabes(t) for w, t in L if w == v) / sum(parle(a) for (w, _), a in zip(L, A) if w == v) for v in VOIX}

def main():
    script, out = sys.argv[1], pathlib.Path(sys.argv[2]); cible = float(sys.argv[3]) if len(sys.argv) > 3 else 6.4
    out.mkdir(parents=True, exist_ok=True); L = lire(script); rates = {v: 0 for v in VOIX}
    with tempfile.TemporaryDirectory() as tmp:
        for tour in range(4):
            mots, A = asyncio.run(passe(L, rates, tmp)); d = debits(L, A)
            print('passe', tour, {VOIX[v]: f'{rates[v]:+d}% -> {d[v]:.2f} syll/s' for v in VOIX})
            if max(abs(d[v] / cible - 1) for v in VOIX) < 0.02: break
            if tour < 3: rates = {v: round(((1 + rates[v] / 100) * cible / d[v] - 1) * 100) for v in VOIX}
    # même volume : un gain par voix, mesuré sur toutes ses répliques
    G = {v: 10 ** ((LUFS - niveau(np.concatenate([a for (w, _), a in zip(L, A) if w == v]))) / 20) for v in VOIX}
    piste, words, t = [], [], 0.0
    for i, ((v, txt), a, ms) in enumerate(zip(L, A, mots)):
        toks = re.findall(r"[\wÀ-ÿœ]+(?:['’-][\wÀ-ÿœ]+)*(?:\s?[?!.,…:]+)?", txt)
        # répartit les temps d'Edge sur les mots du script (comparaison lettre à lettre)
        net = lambda s: re.sub(r'[^\wÀ-ÿœ]', '', s.lower())
        car = [(o + du * k / max(1, len(net(w))), o + du * (k + 1) / max(1, len(net(w))), c) for w, o, du in ms for k, c in enumerate(net(w))]
        assert ''.join(c[2] for c in car) == ''.join(net(k) for k in toks), (txt, ms)
        k, T = 0, []
        for tok in toks: n = len(net(tok)); T.append((tok, car[k][0], car[k + n - 1][1])); k += n
        def blancs(x):                                       # silence max selon la ponctuation du mot qui précède
            av = [tok for tok, s0, _ in T if s0 < x]
            return SUSPENSE if av and '…' in av[-1] else SILENCE
        a, tps = serrer(a * G[v], blancs); seuil = np.abs(a).max() * 0.01; on = np.nonzero(np.abs(a) > seuil)[0]
        d0 = max(0, on[0] / SR - 0.03); d1 = min(len(a) / SR, on[-1] / SR + 0.08)
        seg = a[int(d0 * SR):int(d1 * SR)]; f = int(0.01 * SR); r = np.linspace(0, 1, f); seg[:f] *= r; seg[-f:] *= r[::-1]
        if i:
            p = PAUSE_VOIX if L[i - 1][0] != v else PAUSE
            piste.append(np.zeros(int(p * SR))); t += int(p * SR) / SR
        for tok, s0, e0 in T:
            words.append(dict(w=tok.replace('’', "'"), line=i + 1, voix=v, s=round(t + max(0, tps(s0) - d0), 3), e=round(t + tps(e0) - d0, 3)))
        piste.append(seg); t += len(seg) / SR
    x = np.concatenate(piste)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-af', 'alimiter=limit=0.89:level=0',
                    '-c:a', 'pcm_s16le', str(out / 'voix.wav')], input=x.astype(np.float32).tobytes(), check=True)
    json.dump(words, open(out / 'words.json', 'w'), ensure_ascii=False, indent=0)
    for v in VOIX: print(VOIX[v], 'volume %.1f LUFS' % niveau(np.concatenate([a for (w, _), a in zip(L, A) if w == v]) * G[v]))
    print('durée %.1f s, %d mots, %d paragraphes' % (t, len(words), len(L)))

if __name__ == '__main__': main()
