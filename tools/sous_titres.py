"""Sous-titres de la série : blanc pour la narratrice (N), jaune pour les personnages (P).
  python3 tools/sous_titres.py textes.json video.mp4 dossier_travail sortie.mp4     (sortie "-" : écrit seulement le fichier de sous-titres)"""
import itertools, json, os, re, subprocess as sp, sys
ici = os.path.dirname(os.path.abspath(__file__))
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
def decouper(phrases):
    """phrases : [début, fin, texte, style] → morceaux minutés."""
    L = []
    for a, b, txt, st in phrases:
        m = morceaux(txt); poids = [len(x) + (4 if x[-1] in ".,?!" else 0) for x in m]; t = a
        for x, p in zip(m, poids):
            d = (b - a) * p / sum(poids); L.append((t, t + d, st, x.rstrip(".,").upper())); t += d
    return L
def ecrire(L, T, hauteurs={}):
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
      + "\n".join(f"Dialogue: 0,{tc(a)},{tc(b)},{s},,0,0,{hauteurs.get(x.lower(), 0)},,{{\\fscx88\\fscy88\\t(0,90,\\fscx100\\fscy100)}}{x}" for a, b, s, x in L) + "\n")
if __name__ == "__main__":
    j, video, T, out = sys.argv[1:5]; J = json.load(open(j)); os.makedirs(T, exist_ok=True)
    ecrire(decouper([(a, b, x, (st or ["N"])[0]) for a, b, x, *st in J["phrases"]]), T, J.get("hauteurs", {}))
    if out != "-": sp.run(["ffmpeg", "-v", "error", "-y", "-i", video, "-vf", f"ass={T}/s.ass:fontsdir={T}/police", "-c:v", "libx264", "-preset", "veryfast", "-crf", "20", "-maxrate", "8M", "-bufsize", "16M", "-pix_fmt", "yuv420p", "-c:a", "copy", "-movflags", "+faststart", out], check=True)
