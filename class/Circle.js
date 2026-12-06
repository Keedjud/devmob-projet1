import Vector2D from './Vector2D.js';

/**
 * Un cercle qui se déplace dans un plan « infini » selon sa vélocité.
 */
export default class Circle {
  /**
   * @param {object} options
   * @param {Vector2D} options.position Centre du cercle (en px).
   * @param {number} options.radius Rayon du cercle (en px).
   * @param {string} options.color Couleur CSS de remplissage (ex. "hsl(200, 100%, 50%)").
   * @param {Vector2D} options.velocity Vélocité en px par milliseconde :
   *   la direction du vecteur donne le sens du mouvement, sa longueur la vitesse.
   */
  constructor({ position = new Vector2D(), radius = 100, color = 'hsl(200, 100%, 50%)', velocity = new Vector2D() } = {}) {
    this.position = position;
    this.radius = radius;
    this.color = color;
    this.velocity = velocity;
  }

  /**
   * Dessine le cercle dans le contexte 2D fourni.
   *
   * @param {CanvasRenderingContext2D} ctx
   */
  draw(ctx) {
    // Nouveau chemin : sinon on réutiliserait les arcs des cercles précédents.
    ctx.beginPath();
    // Cercle complet : de 0 à 2π radians.
    ctx.arc(this.position.x, this.position.y, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.fill();
  }

  /**
   * Déplace le cercle selon sa vélocité pendant un intervalle de temps.
   *
   * @param {number} deltaTime Temps écoulé depuis la dernière frame (en ms).
   */
  update(deltaTime) {
    // clone() évite de modifier la vélocité elle-même :
    // déplacement = vélocité (px/ms) × Δt (ms) = px.
    const displacement = this.velocity.clone().multiply(deltaTime);
    this.position.add(displacement);
  }

  /**
   * Compare le rayon de ce cercle avec celui d'un autre.
   * Utilisable directement avec Array.prototype.sort :
   * circles.sort((a, b) => a.compare(b)) trie du plus petit au plus grand.
   *
   * @param {Circle} other L'autre cercle.
   * @returns {number} Négatif si this est plus petit, 0 si égal, positif si plus grand.
   */
  compare(other) {
    return this.radius - other.radius;
  }
}
