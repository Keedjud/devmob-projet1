import Automaton, { ALIVE } from "./Automaton.js";
import Vector2D from "./Vector2D.js";

/**
 * Crée une matrice rows × cols remplie de `value`.
 * (Une nouvelle ligne à chaque fois, comme createGrid dans Automaton.)
 */
function createMatrix(rows, cols, value) {
  return Array.from({ length: rows }, () => new Array(cols).fill(value));
}

/**
 * Automate (terrain) capable de calculer des chemins.
 *
 * Hérite d'Automaton : on garde la grille, la génération et le dessin,
 * et on ajoute seulement ce qui sert à la recherche de chemin.
 * Rappel : ALIVE (1) = case libre, DEAD (0) = mur.
 *
 * Personnalisation : on repère la « grande zone » (la plus grande caverne).
 * Les autres cases libres sont des micro-cavernes, dessinées d'une 3e couleur.
 */
export default class AutomatonWithPathfinding extends Automaton {
  /**
   * @param {object} options Options d'Automaton, plus :
   * @param {string} options.pocketColor Couleur CSS des micro-cavernes.
   */
  constructor({ pocketColor, ...options }) {
    super(options);
    this.pocketColor = pocketColor;
    // mainZone[row][col] vaut true si la case fait partie de la grande zone.
    this.mainZone = createMatrix(this.rows, this.cols, false);
  }

  /**
   * Une case est libre si elle est dans la grille et vivante.
   * (Pas de tore ici : hors de la grille = pas accessible.)
   *
   * @param {number} row
   * @param {number} col
   * @returns {boolean}
   */
  isFree(row, col) {
    const inside = row >= 0 && row < this.rows && col >= 0 && col < this.cols;
    return inside && this.grid[row][col] === ALIVE;
  }

  /**
   * Repère la grande zone : la plus grande caverne (groupe de cases libres reliées).
   * On réutilise flowFieldTo : depuis une case, toutes les cases qu'il atteint
   * forment une caverne. On le fait pour chaque caverne et on garde la plus grande.
   */
  findMainZone() {
    const seen = createMatrix(this.rows, this.cols, false); // cases déjà rangées dans une caverne
    let biggest = [];

    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        if (!this.isFree(row, col) || seen[row][col]) continue;

        // Nouvelle caverne : la case de départ + toutes celles que le BFS a atteintes.
        this.flowFieldTo(row, col);
        const zone = [{ row, col }];
        for (let r = 0; r < this.rows; r++) {
          for (let c = 0; c < this.cols; c++) {
            if (this.flowMap[r][c] !== false) zone.push({ row: r, col: c });
          }
        }

        for (const cell of zone) seen[cell.row][cell.col] = true;
        if (zone.length > biggest.length) biggest = zone;
      }
    }

    this.mainZone = createMatrix(this.rows, this.cols, false);
    for (const cell of biggest) this.mainZone[cell.row][cell.col] = true;
  }

  /**
   * Choisit au hasard une case de la grande zone (pour le départ du cercle :
   * ainsi il ne démarre jamais coincé dans une micro-caverne).
   *
   * @returns {{row: number, col: number} | null} null s'il n'y a aucune case libre.
   */
  randomMainZoneCell() {
    const cells = [];
    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        if (this.mainZone[row][col]) cells.push({ row, col });
      }
    }
    if (cells.length === 0) return null;
    return cells[Math.floor(Math.random() * cells.length)];
  }

  /**
   * Dessine le terrain comme Automaton, puis repeint les micro-cavernes
   * (cases libres hors de la grande zone) avec pocketColor.
   *
   * @param {CanvasRenderingContext2D} ctx
   */
  draw(ctx) {
    super.draw(ctx);
    const size = this.cellSize;
    const inner = Math.max(size - 1, 1); // même taille de case que dans Automaton
    ctx.fillStyle = this.pocketColor;
    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        if (this.isFree(row, col) && !this.mainZone[row][col]) {
          ctx.fillRect(col * size, row * size, inner, inner);
        }
      }
    }
  }

  /**
   * Case -> pixels : position du CENTRE de la case dans le canvas.
   *
   * @param {{row: number, col: number}} cell
   * @returns {Vector2D}
   */
  cellToPosition({ row, col }) {
    return new Vector2D({
      x: (col + 0.5) * this.cellSize,
      y: (row + 0.5) * this.cellSize,
    });
  }

  /**
   * Pixels -> case : quelle case contient ce point du canvas.
   *
   * @param {number} x
   * @param {number} y
   * @returns {{row: number, col: number}}
   */
  positionToCell(x, y) {
    return {
      row: Math.floor(y / this.cellSize),
      col: Math.floor(x / this.cellSize),
    };
  }

  /**
   * Cases libres où l'on peut aller depuis une case (8 voisins, diagonales comprises).
   * Une diagonale n'est permise que si les deux cases orthogonales qui la
   * bordent sont libres : on ne coupe pas le coin d'un mur.
   *
   * L'ORDRE des voisins compte : le BFS compte un pas en diagonale comme un pas droit,
   * donc plusieurs chemins ont souvent le même nombre de pas. Le BFS garde le premier
   * qu'il découvre. En listant d'abord les 4 voisins droits, puis les diagonales,
   * on favorise les pas droits et on évite une partie des zigzags en diagonale.
   * (Le nombre de pas reste le même)
   *
   * @param {{row: number, col: number}} cell
   * @returns {{row: number, col: number}[]}
   */
  getWalkableNeighbors({ row, col }) {
    // Déplacements possibles [dRow, dCol] : d'abord haut, bas, gauche, droite, puis les 4 diagonales.
    const directions = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1], // droits
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1], // diagonales
    ];

    const neighbors = [];
    for (const [dRow, dCol] of directions) {
      const r = row + dRow;
      const c = col + dCol;
      if (!this.isFree(r, c)) continue; // mur ou hors de la grille

      // Diagonale : la case à côté (même ligne) et celle au-dessus/dessous (même colonne) doivent être libres.
      const diagonal = dRow !== 0 && dCol !== 0;
      if (diagonal && !(this.isFree(row, c) && this.isFree(r, col))) continue;

      neighbors.push({ row: r, col: c });
    }
    return neighbors;
  }

  /**
   * Crée la carte de flux vide : une matrice rows × cols remplie de false.
   */
  initFlowMap() {
    this.flowMap = createMatrix(this.rows, this.cols, false);
  }

  /**
   * Calcule, par un parcours en largeur (BFS) depuis la destination, la carte de flux :
   * flowMap[row][col] contient la prochaine case à prendre pour se rapprocher
   * de la destination, ou false (destination, mur ou case inaccessible).
   *
   * @param {number} row Ligne de la destination.
   * @param {number} col Colonne de la destination.
   */
  flowFieldTo(row, col) {
    this.initFlowMap();
    // File d'attente (FIFO) : on ajoute à la fin (push), on retire au début (shift).
    const frontier = [{ row, col }];
    // La destination est marquée pour ne pas être revisitée.
    this.flowMap[row][col] = { row, col };

    while (frontier.length > 0) {
      const current = frontier.shift();
      for (const next of this.getWalkableNeighbors(current)) {
        if (this.flowMap[next.row][next.col] === false) {
          frontier.push(next);
          // Depuis `next`, on va vers `current` : un pas de plus vers la destination.
          this.flowMap[next.row][next.col] = current;
        }
      }
    }

    // Arrivé à destination, il n'y a plus de prochaine case.
    this.flowMap[row][col] = false;
  }

  /**
   * Dessine une image dans une case (ex. Sacha sur la destination),
   * haute comme la case et centrée, sans la déformer.
   *
   * @param {CanvasRenderingContext2D} ctx
   * @param {{row: number, col: number}} cell
   * @param {HTMLImageElement} image Image déjà chargée.
   * @param {number} [alpha=1] Opacité : 1 = opaque, plus petit = transparent.
   */
  drawImageInCell(ctx, cell, image, alpha = 1) {
    const height = this.cellSize;
    const width = (height * image.width) / image.height;
    const center = this.cellToPosition(cell);
    ctx.globalAlpha = alpha;
    ctx.drawImage(
      image,
      center.x - width / 2,
      center.y - height / 2,
      width,
      height,
    );
    ctx.globalAlpha = 1; // on remet l'opacité normale pour la suite du dessin
  }
}
