import Circle from "./Circle.js";

/**
 * Un cercle qui vit sur la grille du terrain.
 *
 * Hérite de Circle (position en pixels, rayon, couleur, dessin) et retient
 * en plus la case où il se trouve : on en aura besoin pour lire la flowMap.
 */
export default class GridCircle extends Circle {
  /**
   * @param {object} options
   * @param {{row: number, col: number}} options.cell Case actuelle du cercle.
   *   Les autres options (position, radius, color) sont celles de Circle.
   */
  constructor({ cell, ...options }) {
    super(options);
    this.cell = cell;
  }
}
