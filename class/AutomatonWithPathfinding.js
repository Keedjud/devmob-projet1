import Automaton, { ALIVE } from "./Automaton.js";
import Vector2D from "./Vector2D.js";

/**
 * Automate (terrain) capable de calculer des chemins.
 *
 * Hérite d'Automaton : on garde la grille, la génération et le dessin,
 * et on ajoute seulement ce qui sert à la recherche de chemin.
 * Rappel : ALIVE (1) = case libre, DEAD (0) = mur.
 */
export default class AutomatonWithPathfinding extends Automaton {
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
   * Choisit une case libre au hasard.
   *
   * @returns {{row: number, col: number} | null} null s'il n'y a aucune case libre.
   */
  randomFreeCell() {
    const freeCells = [];
    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        if (this.isFree(row, col)) freeCells.push({ row, col });
      }
    }
    if (freeCells.length === 0) return null;
    return freeCells[Math.floor(Math.random() * freeCells.length)];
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
   * @param {{row: number, col: number}} cell
   * @returns {{row: number, col: number}[]}
   */
  getWalkableNeighbors({ row, col }) {
    const neighbors = [];
    for (let dRow = -1; dRow <= 1; dRow++) {
      for (let dCol = -1; dCol <= 1; dCol++) {
        if (dRow === 0 && dCol === 0) continue; // la case elle-même

        const r = row + dRow;
        const c = col + dCol;
        if (!this.isFree(r, c)) continue;

        // Diagonale : la case à côté (même ligne) et celle au-dessus/dessous (même colonne) doivent être libres.
        const diagonal = dRow !== 0 && dCol !== 0;
        if (diagonal && !(this.isFree(row, c) && this.isFree(r, col))) continue;

        neighbors.push({ row: r, col: c });
      }
    }
    return neighbors;
  }

  /**
   * Crée la carte de flux vide : une matrice rows × cols remplie de false.
   */
  initFlowMap() {
    this.flowMap = Array.from({ length: this.rows }, () =>
      new Array(this.cols).fill(false),
    );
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
   * Dessine un carré de couleur au milieu d'une case (ex. pour marquer la destination).
   *
   * @param {CanvasRenderingContext2D} ctx
   * @param {{row: number, col: number}} cell
   * @param {string} color
   */
  drawMarker(ctx, { row, col }, color) {
    const margin = this.cellSize * 0.2; // un peu plus petit que la case
    ctx.fillStyle = color;
    ctx.fillRect(
      col * this.cellSize + margin,
      row * this.cellSize + margin,
      this.cellSize - 2 * margin,
      this.cellSize - 2 * margin,
    );
  }
}
