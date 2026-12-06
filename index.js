/**
 * Projet 1 DevMob : recherche de chemin sur un terrain généré par automate cellulaire.
 *
 * Étape 1 : génération du terrain (cavernes) et dessin avec MainLoop.
 * Étape 2 : le terrain sait calculer une carte de flux (flowMap) vers une destination.
 * Cellule vivante (1) = case libre, cellule morte (0) = mur.
 *
 * MainLoop est une variable globale créée par lib/mainloop.min.js (voir index.html).
 */
import AutomatonWithPathfinding from "./class/AutomatonWithPathfinding.js";

// ---------------------------------------------------------------------------
// Paramètres
// ---------------------------------------------------------------------------

const CELL_SIZE = 20; // côté d'une case en pixels
const INITIAL_PROB = 0.55; // probabilité qu'une case soit libre au départ
const GENERATIONS = 8; // générations de lissage pour former des cavernes

// ---------------------------------------------------------------------------
// Canvas
// ---------------------------------------------------------------------------

const ctx = document.querySelector("canvas").getContext("2d");

// Le canvas prend la taille de son affichage CSS (toute la fenêtre).
ctx.canvas.width = ctx.canvas.clientWidth;
ctx.canvas.height = ctx.canvas.clientHeight;

// ---------------------------------------------------------------------------
// Terrain
// ---------------------------------------------------------------------------

// Le terrain est un automate qui sait aussi calculer des chemins (étape 2).
const terrain = new AutomatonWithPathfinding({
  // Math.floor : seulement des cases entières, toutes visibles et cliquables.
  cols: Math.floor(ctx.canvas.width / CELL_SIZE),
  rows: Math.floor(ctx.canvas.height / CELL_SIZE),
  cellSize: CELL_SIZE,
  aliveColor: "hsl(40, 45%, 80%)", // case libre : sable clair
  deadColor: "hsl(220, 25%, 22%)", // mur : bleu ardoise foncé
  // Règle « cavernes » B678/S345678 : regroupe les cases libres en grandes zones.
  birth: new Set([6, 7, 8]),
  survival: new Set([3, 4, 5, 6, 7, 8]),
});

terrain.randomize(INITIAL_PROB);
// Les générations sont calculées une seule fois ici : ensuite le terrain reste fixe.
for (let i = 0; i < GENERATIONS; i++) {
  terrain.step();
}

// ---------------------------------------------------------------------------
// Boucle MainLoop
// ---------------------------------------------------------------------------

// Tick de rendu : on affiche le terrain (il ne change plus, donc pas de setUpdate pour l'instant).
MainLoop.setDraw(() => {
  terrain.draw(ctx);
});

MainLoop.start();
