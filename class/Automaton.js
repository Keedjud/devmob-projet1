import { moduloEuclidian } from '../lib/math.js';

// États possibles d'une cellule.
export const DEAD = 0;
export const ALIVE = 1;

/**
 * Automate cellulaire 2D de type « life-like » (famille du jeu de la vie).
 *
 * La grille est une matrice d'entiers : grid[row][col] vaut ALIVE (1) ou DEAD (0).
 * Les règles suivent la notation Bx/Sy avec le voisinage de Moore (8 voisins) :
 *   - B (birth)    : nombres de voisins vivants qui font NAÎTRE une cellule morte ;
 *   - S (survival) : nombres de voisins vivants qui permettent à une cellule vivante de SURVIVRE.
 * Le jeu de la vie de Conway est B3/S23.
 */
export default class Automaton {
  /**
   * @param {object} options
   * @param {number} options.cols Largeur de la grille (nombre de colonnes).
   * @param {number} options.rows Hauteur de la grille (nombre de lignes).
   * @param {number} [options.cellSize=10] Côté d'une case en pixels.
   * @param {string} [options.aliveColor] Couleur CSS d'une cellule vivante.
   * @param {string} [options.deadColor] Couleur CSS d'une cellule morte.
   * @param {Set<number>} [options.birth] Règle de naissance (par défaut {3}).
   * @param {Set<number>} [options.survival] Règle de survie (par défaut {2, 3}).
   */
  constructor({
    cols,
    rows,
    cellSize = 10,
    aliveColor = 'hsl(140, 80%, 55%)',
    deadColor = 'hsl(220, 15%, 14%)',
    birth = new Set([3]),
    survival = new Set([2, 3]),
  }) {
    this.cols = cols;
    this.rows = rows;
    this.cellSize = cellSize;
    this.aliveColor = aliveColor;
    this.deadColor = deadColor;
    this.birth = birth;
    this.survival = survival;
    // Au départ, toutes les cellules sont mortes.
    this.grid = Automaton.createGrid(rows, cols);
  }

  /**
   * Crée une matrice rows × cols remplie de DEAD.
   * (Array.from avec une fonction crée un NOUVEAU tableau pour chaque ligne ;
   * new Array(rows).fill([...]) partagerait la même ligne partout !)
   *
   * @param {number} rows
   * @param {number} cols
   * @returns {number[][]}
   */
  static createGrid(rows, cols) {
    return Array.from({ length: rows }, () => new Array(cols).fill(DEAD));
  }

  /**
   * Lit une règle au format texte, par ex. "B3/S23" ou "b36/s23".
   *
   * @param {string} text
   * @returns {{birth: Set<number>, survival: Set<number>} | null} null si le texte est invalide.
   */
  static parseRule(text) {
    // B suivi de chiffres 0 à 8, une barre, puis S suivi de chiffres 0 à 8.
    const match = /^\s*B([0-8]*)\s*\/\s*S([0-8]*)\s*$/i.exec(text);
    if (!match) return null;

    // "23" -> ["2", "3"] -> [2, 3] -> Set {2, 3}
    const toSet = (digits) => new Set([...digits].map(Number));
    return { birth: toSet(match[1]), survival: toSet(match[2]) };
  }

  /**
   * Retourne la règle actuelle au format texte, par ex. "B3/S23".
   *
   * @returns {string}
   */
  getRule() {
    const toDigits = (set) => [...set].sort((a, b) => a - b).join('');
    return `B${toDigits(this.birth)}/S${toDigits(this.survival)}`;
  }

  /**
   * Change les règles de l'automate.
   *
   * @param {Set<number>} birth
   * @param {Set<number>} survival
   */
  setRule(birth, survival) {
    this.birth = birth;
    this.survival = survival;
  }

  /**
   * Remplit la grille au hasard : chaque cellule est vivante avec la probabilité `prob`.
   *
   * @param {number} prob Probabilité entre 0 et 1 (ex. 0.1 = 10 % de cellules vivantes).
   */
  randomize(prob) {
    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        this.grid[row][col] = Math.random() < prob ? ALIVE : DEAD;
      }
    }
  }

  /**
   * Tue toutes les cellules.
   */
  clear() {
    this.grid = Automaton.createGrid(this.rows, this.cols);
  }

  /**
   * Change la taille de la grille en conservant les cellules qui restent dedans
   * (utile quand la fenêtre est redimensionnée).
   *
   * @param {number} cols
   * @param {number} rows
   */
  resize(cols, rows) {
    const newGrid = Automaton.createGrid(rows, cols);
    // On recopie uniquement la zone commune à l'ancienne et à la nouvelle grille.
    for (let row = 0; row < Math.min(rows, this.rows); row++) {
      for (let col = 0; col < Math.min(cols, this.cols); col++) {
        newGrid[row][col] = this.grid[row][col];
      }
    }
    this.grid = newGrid;
    this.cols = cols;
    this.rows = rows;
  }

  /**
   * Inverse l'état d'une cellule (vivante <-> morte).
   * Les indices hors grille sont ignorés.
   *
   * @param {number} row
   * @param {number} col
   */
  toggle(row, col) {
    if (row < 0 || row >= this.rows || col < 0 || col >= this.cols) return;
    this.grid[row][col] = this.grid[row][col] === ALIVE ? DEAD : ALIVE;
  }

  /**
   * Compte les voisins vivants d'une cellule (voisinage de Moore : les 8 cases autour).
   * La grille est un tore : les voisins qui dépassent un bord sont pris
   * de l'autre côté grâce au modulo euclidien.
   *
   * @param {number} row
   * @param {number} col
   * @returns {number} Entre 0 et 8.
   */
  countAliveNeighbors(row, col) {
    let count = 0;
    // On parcourt le carré 3×3 centré sur la cellule...
    for (let dRow = -1; dRow <= 1; dRow++) {
      for (let dCol = -1; dCol <= 1; dCol++) {
        // ...sans compter la cellule elle-même.
        if (dRow === 0 && dCol === 0) continue;

        const r = moduloEuclidian(row + dRow, this.rows);
        const c = moduloEuclidian(col + dCol, this.cols);
        // ALIVE vaut 1 et DEAD vaut 0 : on peut simplement additionner.
        count += this.grid[r][c];
      }
    }
    return count;
  }

  /**
   * Calcule la génération suivante (un « tick de simulation »).
   *
   * On ne modifie PAS la grille pendant le parcours : sinon les cellules
   * déjà traitées fausseraient le comptage de leurs voisines. On note
   * d'abord les cellules qui doivent changer d'état, puis on les inverse
   * toutes à la fin.
   */
  step() {
    const toSwitch = [];

    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        const neighbors = this.countAliveNeighbors(row, col);
        const alive = this.grid[row][col] === ALIVE;

        if (alive && !this.survival.has(neighbors)) {
          // Vivante sans assez (ou avec trop) de voisins : elle meurt.
          toSwitch.push([row, col]);
        } else if (!alive && this.birth.has(neighbors)) {
          // Morte avec le bon nombre de voisins : elle naît.
          toSwitch.push([row, col]);
        }
      }
    }

    // Application des changements, une fois toute la grille parcourue.
    for (const [row, col] of toSwitch) {
      this.toggle(row, col);
    }
  }

  /**
   * Dessine la grille dans le canvas. Ne modifie pas l'état de l'automate.
   *
   * @param {CanvasRenderingContext2D} ctx
   */
  draw(ctx) {
    const size = this.cellSize;
    // On laisse 1 px vide entre les cases : le fond du canvas,
    // visible dans ces interstices, dessine la grille.
    const inner = Math.max(size - 1, 1);

    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        ctx.fillStyle = this.grid[row][col] === ALIVE ? this.aliveColor : this.deadColor;
        // X dépend de la colonne, Y de la ligne.
        ctx.fillRect(col * size, row * size, inner, inner);
      }
    }
  }
}
