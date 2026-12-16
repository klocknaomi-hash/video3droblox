# video3droblox

Vidéos storytime TikTok en 3D, avec des personnages en blocs façon avatar de jeu, très travaillés (maquillage, coiffures sculptées). Tout est fait en code : Three.js pour la 3D, Remotion pour le montage. Aucune génération vidéo par IA.

## Format
- 9:16, 1080x1920, 30 fps, 1 min 30 à 2 min
- Histoires originales et complètes en une vidéo (pas de suite) : absurde, horreur, mystère…
- Un plan toutes les 1,5 à 3 s, caméra toujours en mouvement, gros plans sur les réactions
- Sous-titres français mot par mot, blancs avec contour noir, au centre bas
- Voix off ElevenLabs (MP3), plans et sous-titres calés dessus

## Méthode (validation à chaque étape)
1. Idée et accroche · 2. Script voix off · 3. Découpage plan par plan · 4. Persos et décors (captures à côté des références) · 5. Test de 15 s · 6. Vidéo complète

## Organisation
| Dossier | Contenu |
|---|---|
| `episodes/<nn>-<titre>/` | script, découpage, voix, rendu de chaque vidéo |
| `docs/` | outils retenus, analyse de la référence, prompts des fiches personnages |
| `.claude/skills/` | skills utilisés par Claude (Three.js, Remotion, caméra, sous-titres) |
| `third_party/` | licences et provenance du code de tiers |

Les personnages et décors réutilisables iront dans une bibliothèque commune (étape 4).

## Épisodes
| N° | Titre | État |
|---|---|---|
| 01 | Les compliments | script validé, découpage en relecture |
