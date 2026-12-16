# Outils retenus pour les vidéos storytime 3D (style blocs)

Les parties gardées sont copiées dans ce dépôt (`.claude/skills/` et `third_party/`), voir `third_party/README.md`.

| Dépôt | Commit | Parties gardées | Usage |
|---|---|---|---|
| github.com/playlikemen/roblox-reels-skill | fd5397d | skills/roblox-reels, roblox-in-this-town, captions | **Base technique** : Three.js dans Remotion, persos en blocs originaux, visages dessinés, sous-titres mot par mot, mixage, QA par planche de frames. Gabarit `templates/hat-town`. À adapter au français (Whisper multilingue, accents) |
| github.com/CloudAI-X/threejs-skills | 0e18186 | tous les skills | API Three.js à jour (r186) |
| github.com/AustinZ21/cinematic-skills | 0e5b3fe | skills/shot-director | Langage caméra pour le découpage |
| github.com/Stupi9/snx-style-skills | affe29e | reference/style_measurements.json + camera-movement SKILL.md (copiés dans `third_party/snx-style/`) | Mesures du rythme et de la caméra des 20 shorts « In this town » les plus vus. Le reste (Blender + pack de rigs à télécharger) n'est pas notre chaîne |

Écartés :
- MiniMax-AI/MiniMax-H3 : génération vidéo par IA, contraire à la règle du projet.
- bradautomates/claude-video : redondant.
- monu564100/ai-antigravity-video-skill : remplacé par roblox-reels (même principe, mais sur notre chaîne Three.js + Remotion).
- JuneYaooo/rea-video : analyse de la référence faite directement (ffmpeg + lecture des frames).

## Analyse de la vidéo de référence (vidéo TikTok « In this town », non versionnée)
- 576x1024, 30 fps, 90 s dont ~84 s d'histoire + outro TikTok.
- Format « In this town » (règle absurde : chaque fois qu'on dit ton nom, tu gagnes 1 $).
- ~50 coupes en 84 s : un plan toutes les ~1,7 s (mesures snx : médiane 1,4 s).
- Caméra jamais fixe : poussées lentes vers l'avant, quelques travellings et plongées aériennes sur la ville.
- Persos R6 en blocs, visages 2D simples (yeux ronds, sourcils, bouche), grosses expressions sur les moments forts.
- Stickers 3D sur les mots (« +$1 », pièces, compteur « $0 »).
- Sous-titres : 1 mot, jaune-vert, contour noir, vers 60 % de la hauteur (le projet utilisera blanc + contour noir, centre bas).
- Décors lumineux, saturés, ciel bleu ou nuit violette avec guirlandes.

## Réseau
- huggingface.co est bloqué : impossible de télécharger les modèles Whisper. Pour caler le MP3 français : autoriser huggingface.co dans l'environnement, ou utiliser les timestamps ElevenLabs.

## Ambiances sonores
- **moodist** (github.com/remvze/moodist) : 84 sons d'ambiance sous licences Pixabay/CC0. 17 sont copiés dans `montage/public/ambiance` (voir CREDITS.md).
- Écartés : 3D-Ambience-Studio (générateur, pas de sons prêts), 3d-audio-visualizer (visualiseur), OmniAudio (modèle d'IA audio), Omniphony (moteur de son spatial).
