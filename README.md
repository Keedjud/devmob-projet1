# Projet 1 DevMob : recherche de chemin

Un terrain de cavernes est généré par un automate cellulaire. On clique sur une case et Pikachu s'y rend en contournant les murs, case par case, en suivant une carte de flux calculée par un parcours en largeur (BFS).

Énoncé : <https://chabloz.eu/devmobil/projet1.html>

## Lancer

Les modules ES ne fonctionnent pas en ouvrant `index.html` directement (`file://`) : il faut un serveur local.

```bash
npm install
npm run dev
```

Puis ouvrir l'adresse affichée (par défaut <http://localhost:5173>).

## Utilisation

- Cliquer (ou toucher) une case blanche : Sacha y apparaît et Pikachu le rejoint. À l'arrivée, Sacha disparaît : on peut choisir une nouvelle destination.
- Case inaccessible (micro-caverne rouge foncé) : Sacha apparaît en transparence et Pikachu ne bouge pas.
- Les clics sur un mur, hors de la grille ou pendant un trajet sont ignorés.
- Recharger la page génère un nouveau terrain.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `index.html` | Page avec le canvas ; charge MainLoop puis `index.js` |
| `style.css` | Canvas plein écran ; le fond foncé dessine les lignes de la grille |
| `index.js` | Programme principal : paramètres, chargement des images, création du terrain et de Pikachu, clic, boucle MainLoop |
| `class/Automaton.js` | Automate cellulaire du TP2 (grille, règles B/S, `step`, `draw`) |
| `class/AutomatonWithPathfinding.js` | Le terrain : hérite d'Automaton et ajoute voisins accessibles, BFS (`flowFieldTo`), conversions case ↔ pixels, grande zone, dessin des micro-cavernes et d'une image dans une case |
| `class/Circle.js` | Cercle du TP1 (position, rayon, dessin) |
| `class/GridCircle.js` | Cercle posé sur la grille : retient sa case et se déplace en suivant la flowMap (`followFlow`) |
| `class/GridSprite.js` | GridCircle dessiné avec une image : ne redéfinit que `draw` |
| `class/Vector2D.js` | Vecteur 2D fourni (avec `lerp`) |
| `class/Tweens.js` | Gestionnaire de tweens fourni |
| `lib/mainloop.min.js` | Boucle d'animation MainLoop.js |
| `lib/math.js` | `moduloEuclidian` (utilisé par Automaton) |
| `assets/` | Sprites de Pikachu et de Sacha |

Héritage :

- `Automaton` → `AutomatonWithPathfinding`
- `Circle` → `GridCircle` → `GridSprite`

## Fonctionnement

1. **Terrain** : `randomize(0.55)`, puis 8 générations de la règle B678/S345678 au démarrage. Le terrain reste ensuite fixe. Une case vivante (1) est libre, une case morte (0) est un mur.
2. **Voisins** : 8 directions sans traverser les bords ; une diagonale n'est permise que si les deux cases qui la bordent sont libres.
3. **BFS** : `flowFieldTo` part de la destination et remplit `flowMap`, qui donne pour chaque case la prochaine case vers la destination, ou `false` (destination, mur ou case inaccessible).
4. **Destination** : au `pointerdown`, la case est accessible si `flowMap` a une valeur à la case de Pikachu ; sinon on l'indique visuellement.
5. **Animation** : un tween linéaire par case ; la position vaut `start.clone().lerp(end, progress)`. Durée = distance / vitesse, donc une diagonale prend plus de temps. À la fin d'un segment, `onComplete` enchaîne le suivant. Un seul tween à la fois.

## Personnalisations

- **Micro-cavernes** : la plus grande caverne est repérée en réutilisant `flowFieldTo`. Les autres cases libres sont dessinées en rouge foncé, et Pikachu démarre toujours dans la grande caverne.
- **Thème Pokéball** : cases blanches, murs rouges, lignes noires ; Pikachu remplace le cercle (`GridSprite`), Sacha marque la destination et disparaît quand Pikachu le rejoint.
- **Moins de zigzags** : les voisins droits sont listés avant les diagonales. À nombre de pas égal, le BFS garde ainsi plutôt des pas droits (même nombre de pas, environ 40 % de diagonales en moins).

Hors cours : le chargement et le dessin d'images (`new Image()`, `image.decode()`, `ctx.drawImage`). Tout le reste vient des TP et des supports.

## Crédits

- Pokémon, Pikachu et Sacha © Nintendo / Game Freak.
- Sprite de Pikachu : Pokémon Émeraude, via [pokemondb.net](https://pokemondb.net/sprites/pikachu).
- Sprite de Sacha : extrait d'une planche de sprites par streakofsprites.

Projet scolaire, sans but commercial : les sprites restent la propriété de leurs auteurs.
