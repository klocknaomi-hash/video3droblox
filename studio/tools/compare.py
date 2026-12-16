"""Empile la fiche de référence (haut) et notre rendu (bas) : python3 tools/compare.py ref.jpg rendu.png sortie.jpg"""
import sys
from PIL import Image, ImageDraw
a = Image.open(sys.argv[1]).convert('RGB'); b = Image.open(sys.argv[2]).convert('RGB').resize(a.size)
out = Image.new('RGB', (a.width, a.height * 2 + 40), 'white'); out.paste(a, (0, 0)); out.paste(b, (0, a.height + 40))
d = ImageDraw.Draw(out); d.text((10, a.height + 12), 'REFERENCE (haut)  /  RENDU 3D EN CODE (bas)', fill='black')
out.save(sys.argv[3], quality=88)
