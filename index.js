/**
 * Projet 1 DevMob : recherche de chemin sur un terrain généré par automate cellulaire.
 *
 * Étape 1 : génération du terrain (cavernes) et dessin avec MainLoop.
 * Étape 2 : le terrain sait calculer une carte de flux (flowMap) vers une destination.
 * Étape 3 : un personnage est placé au centre d'une case libre au hasard.
 * Étape 4 : un clic choisit la destination (accessible ou non).
 * Étape 5 : le personnage suit la flowMap case par case, animé par des tweens.
 * Personnalisation : les micro-cavernes (hors de la grande zone) ont une 3e couleur
 * et le personnage démarre toujours dans la grande zone.
 * Thème « Pokéball » : couleurs blanc / rouge, Pikachu se déplace, Sacha marque la destination.
 * Cellule vivante (1) = case libre, cellule morte (0) = mur.
 *
 * MainLoop est une variable globale créée par lib/mainloop.min.js (voir index.html).
 */
import AutomatonWithPathfinding from "./class/AutomatonWithPathfinding.js";
import GridSprite from "./class/GridSprite.js";
import Tweens from "./class/Tweens.js";

// ---------------------------------------------------------------------------
// Paramètres
// ---------------------------------------------------------------------------

const CELL_SIZE = 24; // côté d'une case en pixels
const INITIAL_PROB = 0.55; // probabilité qu'une case soit libre au départ
const GENERATIONS = 8; // générations de lissage pour former des cavernes
const SPEED = 0.15; // vitesse de Pikachu en pixels par milliseconde
const UNREACHABLE_ALPHA = 0.5; // Sacha « fantôme » (transparent) si la destination est inaccessible

// ---------------------------------------------------------------------------
// Images
// ---------------------------------------------------------------------------

/**
 * Charge une image et attend qu'elle soit prête à être dessinée.
 *
 * @param {string} src Chemin du fichier image.
 * @returns {Promise<HTMLImageElement>}
 */
async function loadImage(src) {
  const image = new Image();
  image.src = src;
  await image.decode(); // sans ça, drawImage dessinerait une image vide
  return image;
}

const pikachuImage = await loadImage("assets/pikachu.png");
const sachaImage = await loadImage("assets/sacha.png");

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
  // Couleurs d'une Pokéball : blanc, rouge, et les lignes noires (fond du canvas).
  aliveColor: "hsl(0, 0%, 97%)", // case libre : blanc
  deadColor: "hsl(355, 80%, 50%)", // mur : rouge
  pocketColor: "hsl(355, 70%, 28%)", // micro-caverne : rouge foncé, proche des murs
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
// Case de départ : une case de la grande zone. S'il n'y en a aucune, on régénère.
let startCell = terrain.randomMainZoneCell();
while (startCell === null) {
  generateTerrain();
  startCell = terrain.randomMainZoneCell();
}

// ---------------------------------------------------------------------------
// Pikachu (le « cercle » de l'énoncé, dessiné avec un sprite)
// ---------------------------------------------------------------------------

const pikachu = new GridSprite({
  image: pikachuImage,
  cell: startCell,
  position: terrain.cellToPosition(startCell), // centre de la case de départ
  radius: CELL_SIZE / 2, // le sprite a la hauteur d'une case
  speed: SPEED,
});

// Gestionnaire des animations (tweens), mis à jour à chaque tick de simulation.
const tweens = new Tweens();

// ---------------------------------------------------------------------------
// Destination
// ---------------------------------------------------------------------------

let destination = null; // case choisie par l'utilisateur (null = pas encore choisie)
let reachable = false; // Pikachu peut-il atteindre la destination ?

ctx.canvas.addEventListener("pointerdown", (event) => {
  // Le canvas commence en (0, 0) de la fenêtre : clientX/Y sont aussi des coordonnées du canvas.
  const cell = terrain.positionToCell(event.clientX, event.clientY);

  // Pendant un trajet, on ignore les clics (un seul déplacement à la fois).
  if (pikachu.isMoving) return;
  // On ignore les clics hors de la grille ou sur un mur.
  if (!terrain.isFree(cell.row, cell.col)) return;
  // Pikachu est déjà sur cette case : rien à faire.
  if (cell.row === pikachu.cell.row && cell.col === pikachu.cell.col) return;

  destination = cell;
  terrain.flowFieldTo(cell.row, cell.col);
  // Si la case de Pikachu n'a pas de « prochaine case », il ne peut pas atteindre la destination.
  reachable = terrain.flowMap[pikachu.cell.row][pikachu.cell.col] !== false;
  // Chemin trouvé : Pikachu part en suivant la flowMap.
  if (reachable) pikachu.followFlow(terrain, tweens);
});

// ---------------------------------------------------------------------------
// Boucle MainLoop
// ---------------------------------------------------------------------------

// Tick de simulation : on fait avancer les tweens du temps écoulé (dt en ms).
MainLoop.setUpdate((dt) => {
  tweens.update(dt);
});

// Tick de rendu : le terrain d'abord, puis Sacha (destination) et Pikachu par-dessus.
MainLoop.setDraw(() => {
  // On efface tout : sinon Pikachu laisse des traces dans les interstices entre les cases.
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  terrain.draw(ctx);
  // Pikachu a rejoint Sacha (il est sur la case de destination) : Sacha disparaît.
  const arrived =
    destination !== null &&
    pikachu.cell.row === destination.row &&
    pikachu.cell.col === destination.col;
  if (destination !== null && !arrived) {
    // Accessible : Sacha normal. Inaccessible : Sacha transparent (« on ne peut pas l'atteindre »).
    terrain.drawImageInCell(
      ctx,
      destination,
      sachaImage,
      reachable ? 1 : UNREACHABLE_ALPHA,
    );
  }
  pikachu.draw(ctx);
});

MainLoop.start();
