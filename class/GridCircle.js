import Circle from "./Circle.js";

/**
 * Un cercle qui vit sur la grille du terrain.
 *
 * Hérite de Circle (position en pixels, rayon, couleur, dessin) et retient
 * en plus la case où il se trouve : on en a besoin pour lire la flowMap.
 * Il se déplace de centre de case en centre de case avec des tweens.
 */
export default class GridCircle extends Circle {
  /**
   * @param {object} options
   * @param {{row: number, col: number}} options.cell Case actuelle du cercle.
   * @param {number} options.speed Vitesse de déplacement en pixels par milliseconde.
   *   Les autres options (position, radius, color) sont celles de Circle.
   */
  constructor({ cell, speed, ...options }) {
    super(options);
    this.cell = cell;
    this.speed = speed;
    this.isMoving = false; // vrai pendant un trajet : sert à ignorer les clics
  }

  /**
   * Avance d'une case en suivant la flowMap, puis recommence jusqu'à la destination.
   * Un seul tween à la fois : le suivant n'est créé qu'à la fin du précédent.
   *
   * @param {AutomatonWithPathfinding} terrain Terrain dont la flowMap est déjà calculée.
   * @param {Tweens} tweens Gestionnaire de tweens mis à jour dans la boucle.
   */
  followFlow(terrain, tweens) {
    const next = terrain.flowMap[this.cell.row][this.cell.col];
    // false : on est arrivé (ou aucun chemin) -> on s'arrête.
    if (next === false) {
      this.isMoving = false;
      return;
    }
    this.isMoving = true;

    // start est copié une fois : il reste fixe pendant tout le segment.
    const start = this.position.clone();
    const end = terrain.cellToPosition(next);
    // Durée = distance / vitesse : une diagonale (plus longue) prend donc plus de temps.
    const distance = Math.hypot(end.x - start.x, end.y - start.y);

    tweens.create({
      dur: distance / this.speed,
      ease: "linear",
      // progress va de 0 à 1 : lerp place le cercle entre start et end.
      animate: (progress) => {
        this.position = start.clone().lerp(end, progress);
      },
      // Segment terminé : on est sur la nouvelle case, on enchaîne le suivant.
      onComplete: () => {
        this.cell = next;
        this.followFlow(terrain, tweens);
      },
    });
  }
}
