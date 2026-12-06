/**
 * Petites fonctions mathématiques utilitaires.
 */

/**
 * Modulo euclidien : contrairement à l'opérateur % de JavaScript,
 * le résultat est toujours positif (entre 0 et op2 exclu).
 * Exemple : -1 % 10 donne -1, alors que moduloEuclidian(-1, 10) donne 9.
 *
 * Dans l'automate, cela « enroule » les indices hors de la grille :
 * la colonne -1 devient la dernière colonne, la colonne `cols` devient la 0.
 * La grille se comporte alors comme un tore plat (pas de bords).
 *
 * @param {number} op1 Le dividende.
 * @param {number} op2 Le diviseur (positif).
 * @returns {number} Le reste, dans l'intervalle [0, op2[.
 */
export function moduloEuclidian(op1, op2) {
  return ((op1 % op2) + op2) % op2;
}
