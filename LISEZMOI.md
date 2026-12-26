# Pyramide – 3 mini-jeux

Appli mobile installable (PWA) : fonctionne hors ligne, plein écran, s'ajoute à l'écran d'accueil.

## Essayer tout de suite
Ouvre `pyramide.html` (fichier unique) dans le navigateur de ton téléphone.

## Installer comme une vraie appli
1. Mets le contenu du dossier sur un hébergement HTTPS gratuit (Netlify Drop, GitHub Pages, Cloudflare Pages).
2. Ouvre l'adresse sur le téléphone :
   - **Android (Chrome)** : menu ⋮ → « Installer l'application ».
   - **iPhone (Safari)** : Partager → « Sur l'écran d'accueil ».

## Publier sur le Play Store / l'App Store
- Android : https://www.pwabuilder.com génère un paquet (.aab) à partir de l'adresse hébergée.
- iOS : encapsule le dossier avec Capacitor (`npx cap add ios`).

## Contenu
- `index.html`, `style.css`, `app.js` : interface
- `engine.js` : génération des niveaux et validation
- `tree-fr.js`, `tree-en.js` : expressions du mode 1 ; `data.js` : mots à découper (mode 2)
- `manifest.webmanifest`, `sw.js`, `icons/` : installation et mode hors ligne

## Principe
Touche deux cases mobiles pour les échanger. Les points ● entre les cases sont de simples repères visuels (ils ne vérifient rien). Quand ta grille te semble juste, appuie sur **Confirmer**. Le nombre d'essais est limité (3 à 6 selon la taille) : une fois épuisés, la solution s'affiche.

## Les modes (30 niveaux, 1000 pour Calcul)
1. **Associations de mots** : un arbre d'expressions. Chaque mot forme une expression avec chacun des deux mots placés sous lui, lue de haut en bas (ex. at → last → minute → detail). Bouton « Mots : FR / EN » sur l'accueil pour choisir la langue.
2. **Construction de mots** : deux fragments reliés doivent former un mot complet.
3. **Calcul** (**1000 niveaux**, par pages de 50) : chaque case est le résultat de l'opération de la rangée sur les deux cases du dessous. Niveaux 1–30 : + − ×. Ensuite : ÷, puissances, restes, PGCD/PPCM ; dès le niveau 61 les cases peuvent être « déguisées » en expressions (arithmétique, puissances, racines, factorielles, combinaisons, logarithmes, déterminants et produits scalaires de matrices 2×2). Voir mathlevels.js. Test : 
ode test-levels.js.
4. **Endless** : les 3 modes s'enchaînent au hasard avec une difficulté croissante. La série s'arrête quand tu épuises tes essais ; le record est sauvegardé.

## Ajouter des expressions
`tree-fr.js` et `tree-en.js` : une ligne par mot, `premier>second1,second2,...` signifie que « premier second1 » est une expression valide.
5. **Endless Calcul** (en haut de la liste des niveaux Calcul) : pyramides générées à chaque fois, jamais deux fois la même (l'historique est sauvegardé) et jamais l'un des 30 niveaux normaux. La difficulté continue de monter au-delà du niveau 30. Record séparé.
