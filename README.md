# 🎮 3D Games — l'appli

Jeux multijoueurs entre potes (Undercover, Loup-Garou, Prop Hunt, Murder Mystery, Pixel Wars…).
L'appli ouvre le site https://threed-games-svu6.onrender.com : **on joue avec ceux qui sont sur le navigateur**, et elle se met à jour toute seule.
Elle utilise la carte graphique dédiée des PC portables : souvent bien plus fluide que le navigateur.

## Télécharger
- **Windows** : [3D-Games-Setup.exe](https://github.com/rafmir06/3D-Games-app/releases/latest/download/3D-Games-Setup.exe) (installateur) ou [3D-Games-portable.exe](https://github.com/rafmir06/3D-Games-app/releases/latest/download/3D-Games-portable.exe) (sans installation)
  → Windows affiche « Windows a protégé votre ordinateur » : **Informations complémentaires → Exécuter quand même** (appli non signée).
- **Mac** : [3D-Games-mac.dmg](https://github.com/rafmir06/3D-Games-app/releases/latest/download/3D-Games-mac.dmg)
  → glisse 3D Games dans Applications, ouvre-la une fois, puis **Réglages Système → Confidentialité et sécurité → Ouvrir quand même** (appli non signée).

## Touches
F11 (Mac : Ctrl+Cmd+F) plein écran · F5 recharger · Ctrl+F5 recharger sans le cache.

## Construire
`npm install` puis `npm run dist` (Windows) / `npm run dist:mac` (sur un Mac). Une nouvelle version publiée = changer `version` dans `package.json`, puis pousser un tag `v<version>` : GitHub Actions construit Windows + Mac et les met dans la Release.
