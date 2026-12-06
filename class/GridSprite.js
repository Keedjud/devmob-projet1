import GridCircle from "./GridCircle.js";

/**
 * Un GridCircle dessiné avec une image (sprite) au lieu d'un rond.
 *
 * Tout le reste est hérité sans changement : case, vitesse, déplacement
 * (followFlow avec tween + lerp). On redéfinit seulement draw().
 */
export default class GridSprite extends GridCircle {
  /**
   * @param {object} options
   * @param {HTMLImageElement} options.image Image déjà chargée à dessiner.
   *   Les autres options sont celles de GridCircle (cell, speed, position, radius).
   */
  constructor({ image, ...options }) {
    super(options);
    this.image = image;
  }

  /**
   * Dessine l'image centrée sur la position, haute de 2 × rayon (le diamètre du cercle).
   *
   * @param {CanvasRenderingContext2D} ctx
   */
  draw(ctx) {
    const height = this.radius * 2;
    // Largeur proportionnelle : l'image n'est pas déformée.
    const width = (height * this.image.width) / this.image.height;
    // drawImage(image, x, y, largeur, hauteur) : (x, y) est le coin haut-gauche.
    ctx.drawImage(this.image, this.position.x - width / 2, this.position.y - height / 2, width, height);
  }
}
