# Clay & Cocoa

[Ouvrir en réalité augmentée](https://miikeydev.github.io/clay-and-cocoa/) · [Voir sans caméra](https://miikeydev.github.io/clay-and-cocoa/?preview=1) · [Afficher la carte sur tablette](https://miikeydev.github.io/clay-and-cocoa/carte.html)

Posez la carte sur une table et cadrez-la entièrement une première fois. La caméra s’active après un appui sur le bouton. Le traitement vidéo est local. Après la première détection, les tasses restent visibles et l’animation continue même si la carte sort du cadre. Le bouton Rejouer relance les 21,5 secondes de transformation.

Quand l’image devient illisible, la rotation du téléphone prend le relais. Sans capteurs, la scène s’incline progressivement de profil. La position reste approximative pendant cette période, surtout si vous déplacez le téléphone latéralement. Les tasses se recalent en douceur quand la carte redevient visible.

Le QR ouvre la page. Pour le suivi, MindAR utilise l’image du recto. Si le suivi décroche, un second détecteur compare les contours et les couleurs de la carte. Il fonctionne mieux sur un support uni clair, avec les quatre coins visibles. Pour désactiver ce détecteur, ajouter `?outline=0`.

Le bouton **Vue 3D** apparaît à la fin ou pendant la recherche de la carte. Il conserve le temps de l’animation et permet de faire tourner la vue avec le doigt. La caméra reste active pendant cette consultation pour pouvoir reprendre la réalité augmentée. [Examiner directement les tasses de profil sans activer la caméra](https://miikeydev.github.io/clay-and-cocoa/?preview=1&profile=1).

## Lancer

Avec Node.js 22.12+ et Chrome installé, exécuter à la racine du dépôt

```sh
npm ci
npm run dev
```

Ouvrir l’URL locale de Vite et ajouter `?preview=1` pour voir la scène sans caméra. Faire glisser pour changer d’angle. Ajouter `&t=23` pour figer la scène finale. Pour le suivi, utiliser HTTPS ou localhost.

## Remplacer la cible

1. Préparer un PNG de la face imprimée au format 63 × 88 mm en portrait (1260 × 1760 px) sans fond perdu. Le compilateur accepte aussi le format A5 paysage. Garder les détails contrastés sur toute la carte. Préférer une plastification mate.
2. Vérifier que l’image est publiable. Le dépôt et la cible compilée sont publics. Masquer les informations privées avant compilation, sans modifier le cadrage.
3. Exécuter les commandes suivantes. La compilation MindAR utilise Chrome en local et crée `public/target.png` et `public/targets.mind` à l’index 0.

```sh
npm run target -- "chemin/target.png"
node tools/card-signature.mjs
npm run build
npm test
```

Si le PNG et le fichier MindAR sont déjà prêts, remplacer les deux fichiers dans `public/` puis régénérer la signature avec `node tools/card-signature.mjs` avant le build et les tests. Le test Chrome décode le QR et simule la caméra. Vérifier aussi la carte imprimée sur téléphone.

## Publier

GitHub Pages sert le dossier `docs/` de la branche `main`. Après avoir vérifié le résultat et les fichiers à publier, exécuter

```sh
git add public/target.png public/targets.mind src/card-signature.json docs
git commit -m "Update tracking card"
git push origin main
```

L’URL reste identique. Imprimer [la planche A4](print/Toits/Paris-A4.pdf) à 100 % et découper aux repères. Le QR se trouve dans la lucarne.

## Création

- [Fichier Blender](art/cups.blend) avec formes Ball et Bowl, textures intégrées, studio et caméra. [Rendu de travail](art/study.png).
- Les émaux de l’étude [Soleil](art/soleil.png) et [Lune](art/lune.png) sont intégrés dans Blender. La version web dessine les deux monogrammes sur les UV dans [glaze.js](src/glaze.js). Les boissons, les anses et la vapeur sont animées dans Three.js à partir de [story.js](src/story.js).
- [Modèle GLB](public/cups.glb) exporté par `art/kiln.py`. Après tout nouvel export, lancer `node tools/web-mesh.mjs` pour reconstruire le [modèle web](public/wheel.glb) sans les anciennes textures. Pour une carte de 63 mm, les tasses atteignent environ 8,7 et 9,6 cm de haut quand le cadrage le permet. Le premier cadrage fixe la taille pour toute la séance. Utilisez deux doigts pour la modifier ou touchez deux fois pour recadrer.
- Pour une carte à plat, la verticale du téléphone aide à corriger la pente estimée par MindAR. Les angles restent en mémoire sur le téléphone. Si le navigateur demande une autorisation, elle est facultative. Pour comparer avec le suivi par image seule, ajouter `?tilt=0` à l’URL.
- Le suivi attend trois mesures cohérentes et filtre séparément la position dans le cadre, la profondeur et la rotation. Les contrôles numériques se lancent avec `npm run check:math`. Ils fonctionnent sans navigateur ni rendu.
- MindAR 1.2.5 sous [licence MIT](src/mindar/LICENSE), avec adaptations locales pour Three.js, la lecture vidéo, la gestion des erreurs et le chargement dans le navigateur.
