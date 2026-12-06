/**
 * Projet 1 DevMob : recherche de chemin sur un terrain généré par automate cellulaire.
 *
 * Étape 1 : génération du terrain (cavernes) et dessin avec MainLoop.
 * Étape 2 : le terrain sait calculer une carte de flux (flowMap) vers une destination.
 * Étape 3 : un cercle est placé au centre d'une case libre au hasard.
 * Étape 4 : un clic choisit la destination (verte si accessible, rouge sinon).
 * Étape 5 : le cercle suit la flowMap case par case, animé par des tweens.
 * Personnalisation : les micro-cavernes (hors de la grande zone) ont une 3e couleur
 * et le cercle démarre toujours dans la grande zone.
 * Cellule vivante (1) = case libre, cellule morte (0) = mur.
 *
 * MainLoop est une variable globale créée par lib/mainloop.min.js (voir index.html).
 */
import AutomatonWithPathfinding from "./class/AutomatonWithPathfinding.js";
import GridCircle from "./class/GridCircle.js";
import Tweens from "./class/Tweens.js";

// ---------------------------------------------------------------------------
// Paramètres
// ---------------------------------------------------------------------------

const CELL_SIZE = 20; // côté d'une case en pixels
const INITIAL_PROB = 0.55; // probabilité qu'une case soit libre au départ
const GENERATIONS = 8; // générations de lissage pour former des cavernes
const SPEED = 0.15; // vitesse du cercle en pixels par milliseconde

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
  pocketColor: "hsl(220, 12%, 42%)", // micro-caverne : gris-bleu, proche des murs
  // Règle « cavernes » B678/S345678 : regroupe les cases libres en grandes zones.
  birth: new Set([6, 7, 8]),
  survival: new Set([3, 4, 5, 6, 7, 8]),
});

/**
 * Génère un nouveau terrain : hasard puis lissage, puis repérage de la grande zone.
 * Les générations sont calculées une seule fois ici : ensuite le terrain reste fixe.
 */
function generateTerrain() {
  terrain.randomize(INITIAL_PROB);
  for (let i = 0; i < GENERATIONS; i++) {
    terrain.step();
  }
  terrain.findMainZone();
}

generateTerrain();
// Case de départ du cercle : une case de la grande zone. S'il n'y en a aucune, on régénère.
let startCell = terrain.randomMainZoneCell();
while (startCell === null) {
  generateTerrain();
  startCell = terrain.randomMainZoneCell();
}

// ---------------------------------------------------------------------------
// Cercle
// ---------------------------------------------------------------------------

const circle = new GridCircle({
  cell: startCell,
  position: terrain.cellToPosition(startCell), // centre de la case de départ
  radius: CELL_SIZE * 0.35, // tient dans une case
  color: "hsl(200, 90%, 45%)", // bleu : bien visible sur le sable et les murs
  speed: SPEED,
});

// Gestionnaire des animations (tweens), mis à jour à chaque tick de simulation.
const tweens = new Tweens();

// ---------------------------------------------------------------------------
// Destination
// ---------------------------------------------------------------------------

const REACHABLE_COLOR = "hsl(130, 70%, 40%)"; // vert : un chemin existe
const UNREACHABLE_COLOR = "hsl(0, 80%, 50%)"; // rouge : aucun chemin

let destination = null; // case choisie par l'utilisateur (null = pas encore choisie)
let reachable = false; // le cercle peut-il atteindre la destination ?

ctx.canvas.addEventListener("pointerdown", (event) => {
  // Le canvas commence en (0, 0) de la fenêtre : clientX/Y sont aussi des coordonnées du canvas.
  const cell = terrain.positionToCell(event.clientX, event.clientY);

  // Pendant un trajet, on ignore les clics (un seul déplacement à la fois).
  if (circle.isMoving) return;
  // On ignore les clics hors de la grille ou sur un mur.
  if (!terrain.isFree(cell.row, cell.col)) return;
  // Le cercle est déjà sur cette case : rien à faire.
  if (cell.row === circle.cell.row && cell.col === circle.cell.col) return;

  destination = cell;
  terrain.flowFieldTo(cell.row, cell.col);
  // Si la case du cercle n'a pas de « prochaine case », il ne peut pas atteindre la destination.
  reachable = terrain.flowMap[circle.cell.row][circle.cell.col] !== false;
  // Chemin trouvé : le cercle part en suivant la flowMap.
  if (reachable) circle.followFlow(terrain, tweens);
});

// ---------------------------------------------------------------------------
// Boucle MainLoop
// ---------------------------------------------------------------------------

// Tick de simulation : on fait avancer les tweens du temps écoulé (dt en ms).
MainLoop.setUpdate((dt) => {
  tweens.update(dt);
});

// Tick de rendu : le terrain d'abord, puis la destination et le cercle par-dessus.
MainLoop.setDraw(() => {
  // On efface tout : sinon le cercle laisse des traces dans les interstices entre les cases.
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  terrain.draw(ctx);
  if (destination !== null) {
    terrain.drawMarker(ctx, destination, reachable ? REACHABLE_COLOR : UNREACHABLE_COLOR);
  }
  circle.draw(ctx);
});

MainLoop.start();
