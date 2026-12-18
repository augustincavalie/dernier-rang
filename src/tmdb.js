// Acteurs crédités d'un film (réponse TMDB avec credits) : dans l'ordre du générique, sans les rôles non crédités, 30 au maximum.
export const actorsOf = (credits) =>
  (credits?.cast || [])
    .filter((c) => c.name && !/uncredited|non crédité/i.test(c.character || ''))
    .slice(0, 30)
    .map((c) => c.name)
