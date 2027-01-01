"""Monte une vidéo Grok : pose la voix off par morceaux, baisse le son des clips dessous, ajoute musique et sous-titres.
  python3 tools/monter_grok.py plan.json video.mp4 voix.wav dossier_travail sortie.mp4
plan.json : voix [début, fin, place dans la vidéo, texte] ; personnages [début, fin, texte] ; musique (voir musique.py)"""
import itertools, json, os, re, subprocess as sp, sys, numpy as np
from scipy.ndimage import uniform_filter1d
from scipy.io import wavfile
plan, video, voix, T, out = sys.argv[1:6]; os.makedirs(T, exist_ok=True)
P = json.load(open(plan)); SR = 48000; ici = os.path.dirname(os.path.abspath(__file__))
def lire(f):
    b = sp.run(["ffmpeg", "-v", "error", "-i", f, "-ar", str(SR), "-ac", "2", "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(b, np.float32).reshape(-1, 2).copy()
db = lambda x: 10 ** (x / 20)
clip = lire(video); V = lire(voix); N = len(clip); nar = np.zeros((N, 2), np.float32); duck = np.zeros(N, np.float32); fin = -1
niv = float(np.median([20 * np.log10(np.sqrt((V[int(a * SR):int(b * SR)] ** 2).mean())) for a, b, *_ in P["voix"]]))
for a, b, t, txt in P["voix"]:
    s = V[int(a * SR):int(b * SR)].copy(); f = int(.02 * SR); s[:f] *= np.linspace(0, 1, f)[:, None]; s[-f:] *= np.linspace(1, 0, f)[:, None]
    s *= db(float(np.clip(niv - 20 * np.log10(np.sqrt((s ** 2).mean())), 0, 4)))  # remonte les phrases trop faibles
    i = int(t * SR); assert i >= fin, f"chevauchement : {txt}"; fin = i + len(s); assert fin <= N, txt
    nar[i:fin] += s; duck[max(0, i - int(.1 * SR)):fin + int(.1 * SR)] = 1
for a, b, txt in P["personnages"]:
    for x, _, t, n in [(q[1] - q[0], 0, q[2], q[3]) for q in P["voix"]]: assert t >= b or t + x <= a + .05, f"{n} / {txt}"
M = P["musique"]
if "fichier" in M: mus = lire(M["fichier"])[int(M.get("debut", 0) * SR):][:N]; assert len(mus) == N, "musique trop courte"
else:
    json.dump(M, open(f"{T}/mus.json", "w")); sp.run([sys.executable, f"{ici}/musique.py", f"{T}/mus.json", f"{T}/mus.wav"], check=True); mus = lire(f"{T}/mus.wav")[:N]
duck = uniform_filter1d(duck, int(.16 * SR))
parle = np.zeros(N, np.float32)
for a, b, _ in P["personnages"]: parle[int(a * SR):int(b * SR)] = 1
parle = uniform_filter1d(parle, int(.16 * SR))
rms = lambda x: np.sqrt((x[np.abs(x).max(1) > .003] ** 2).mean())
nar *= db(-15.5) / rms(nar); mus *= db(M.get('niveau', -27)) / rms(mus)
mix = nar + clip * (db(-2) * (1 + duck * (db(-11) - 1)))[:, None] + mus * (1 + np.maximum(duck * .25, parle * .45) * -1)[:, None]
fo = int(.25 * SR); mix[-fo:] *= np.linspace(1, 0, fo)[:, None]
wavfile.write(f"{T}/mix.wav", SR, mix.astype(np.float32)); wavfile.write(f"{T}/nar.wav", SR, nar)
# sous-titres
def tc(s): return f"{int(s//3600)}:{int(s//60)%60:02d}:{s%60:05.2f}"
def morceaux(txt):
    """Coupe aux virgules et aux points, puis en morceaux équilibrés de 18 lettres au plus : pas de mot seul en fin de phrase."""
    o = []
    for ph in re.findall(r"[^,.?!]+[,.?!]*", txt.replace(" ?", "\u00a0?").replace(" !", "\u00a0!")):
        m = ph.strip().split(" "); n = 1
        while True:
            coupes = min((c for c in itertools.combinations(range(1, len(m)), n - 1)), key=lambda c: max(len(" ".join(m[a:b])) for a, b in zip((0,) + c, c + (len(m),))))
            x = [" ".join(m[a:b]) for a, b in zip((0,) + coupes, coupes + (len(m),))]
            if max(map(len, x)) <= 18 or n >= len(m): break
            n += 1
        o += x
    return o
L = []
for a, b, txt, st in [(t, t + b - a, x, "N") for a, b, t, x in P["voix"]] + [(a, b, x, "P") for a, b, x in P["personnages"]]:
    m = morceaux(txt); poids = [len(x) + (4 if x[-1] in ".,?!" else 0) for x in m]; t = a
    for x, p in zip(m, poids):
        d = (b - a) * p / sum(poids); L.append((t, t + d, st, x.rstrip(".,").upper())); t += d
L.sort()
police = f"{T}/police"; os.makedirs(police, exist_ok=True)
sp.run([sys.executable, "-m", "fontTools", "varLib.instancer", f"{ici}/../montage/public/fonts/Montserrat.ttf", "wght=800", "-o", f"{police}/M0.ttf"], check=True, capture_output=True)
from fontTools.ttLib import TTFont
F = TTFont(f"{police}/M0.ttf")
for n in F["name"].names:
    if n.nameID in (1, 3, 4, 6, 16): n.string = "SousTitre"
    if n.nameID in (2, 17): n.string = "Regular"
F["OS/2"].usWeightClass = 400; F.save(f"{police}/M.ttf"); os.remove(f"{police}/M0.ttf")
nom = "SousTitre"
S = lambda n, c: f"Style: {n},{nom},104,{c},{c},&H00101010,&H78000000,0,0,0,0,100,100,0,0,1,8,3,2,60,60,500,1"
open(f"{T}/s.ass", "w").write("[Script Info]\nScriptType: v4.00+\nPlayResX: 1080\nPlayResY: 1920\nWrapStyle: 0\n\n[V4+ Styles]\nFormat: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding\n"
  + S("N", "&H00FFFFFF") + "\n" + S("P", "&H0035D8FF") + "\n\n[Events]\nFormat: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text\n"
  + "\n".join(f"Dialogue: 0,{tc(a)},{tc(b)},{s},,0,0,{P.get("hauteurs", {}).get(x.lower(), 0)},,{{\\fscx88\\fscy88\\t(0,90,\\fscx100\\fscy100)}}{x}" for a, b, s, x in L) + "\n")
if out == "-": sys.exit()
sp.run(["ffmpeg", "-v", "error", "-y", "-i", video, "-i", f"{T}/mix.wav", "-map", "0:v", "-map", "1:a", "-vf", f"ass={T}/s.ass:fontsdir={police}",
  "-af", "alimiter=limit=0.84:level=false,aresample=48000", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-maxrate", "7M", "-bufsize", "14M", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", out], check=True)
