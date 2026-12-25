# Clay & Cocoa

[Ouvrir en réalité augmentée](https://miikeydev.github.io/clay-and-cocoa/) · [Voir sans caméra](https://miikeydev.github.io/clay-and-cocoa/?preview=1) · [Afficher la carte sur tablette](https://miikeydev.github.io/clay-and-cocoa/carte.html)

Posez la carte sur une table et cadrez-la entièrement, légèrement de biais pour voir les émaux. La caméra s’active après un appui sur le bouton. Le traitement vidéo est local. La scène se met en pause en cas de perte du suivi et reprend au même instant. Le bouton Rejouer relance les 21,5 secondes de transformation.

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
npm run build
npm test
```

Si le PNG et le fichier MindAR sont déjà prêts, remplacer les deux fichiers dans `public/` puis lancer uniquement le build et les tests. Le test Chrome décode le QR et simule la caméra. Vérifier aussi la carte imprimée sur téléphone.

## Publier

GitHub Pages sert le dossier `docs/` de la branche `main`. Après avoir vérifié le résultat et les fichiers à publier, exécuter

```sh
git add public/target.png public/targets.mind docs
git commit -m "Update tracking card"
git push origin main
```

L’URL reste identique. Imprimer [la planche A4](print/Toits/Paris-A4.pdf) à 100 % et découper aux repères. Le QR se trouve dans la lucarne.

## Création

- [Fichier Blender](art/cups.blend) avec formes Ball et Bowl, textures intégrées, studio et caméra. [Rendu de travail](art/study.png).
- [Textures Soleil](art/soleil.png) et [Lune](art/lune.png) illustrées par le script `art/paint.py` (Pillow et NumPy).
- [Modèle GLB](public/cups.glb) exporté par `art/kiln.py`. Pour une carte de 63 mm, les tasses mesurent environ 7,8 et 8,6 cm de haut quand le cadrage le permet, soit 27 cm de large ensemble avec les anses. Le cadrage automatique réduit cette taille de près. Écartez ou rapprochez deux doigts pour la régler à la main. Un double appui réactive le cadrage automatique. La chronologie, les émaux, le chocolat et la vapeur sont animés dans Three.js à partir de `src/story.js`.
- MindAR 1.2.5 sous [licence MIT](src/mindar/LICENSE), avec adaptations locales pour Three.js, la lecture vidéo, la gestion des erreurs et le chargement dans le navigateur.
