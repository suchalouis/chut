/** Générateur aléatoire : renvoie un nombre dans [0, 1). Injectable pour les tests. */
export type Random = () => number;

/** Aléatoire par défaut, basé sur la source cryptographique du runtime. */
export const cryptoRandom: Random = () => {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] / 2 ** 32;
};

function shuffle<T>(items: readonly T[], random: Random): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Attribue à chaque participant une personne à qui offrir un cadeau.
 *
 * Garanties : personne ne se tire soi-même, chacun offre et reçoit exactement
 * un cadeau, et aucune exclusion (« giver ne tire pas excluded ») n'est violée.
 * Le parcours est exhaustif (backtracking) : renvoie `null` si et seulement si
 * aucune attribution ne respecte les contraintes.
 *
 * L'ordre des candidats est mélangé pour que chaque tirage valide soit possible ;
 * les donneurs ayant le moins de choix sont traités en premier pour élaguer tôt.
 */
export function drawAssignments(
  participants: readonly string[],
  exclusions: readonly { giver: string; excluded: string }[],
  random: Random,
): Map<string, string> | null {
  const forbidden = new Map<string, Set<string>>(
    participants.map((p) => [p, new Set([p])]),
  );
  for (const { giver, excluded } of exclusions) forbidden.get(giver)?.add(excluded);

  const candidates = new Map(
    participants.map((giver) => [
      giver,
      shuffle(
        participants.filter((r) => !forbidden.get(giver)!.has(r)),
        random,
      ),
    ]),
  );

  const givers = shuffle(participants, random).sort(
    (a, b) => candidates.get(a)!.length - candidates.get(b)!.length,
  );

  const result = new Map<string, string>();
  const taken = new Set<string>();

  const solve = (index: number): boolean => {
    if (index === givers.length) return true;
    const giver = givers[index];
    for (const receiver of candidates.get(giver)!) {
      if (taken.has(receiver)) continue;
      taken.add(receiver);
      result.set(giver, receiver);
      if (solve(index + 1)) return true;
      taken.delete(receiver);
      result.delete(giver);
    }
    return false;
  };

  return solve(0) ? result : null;
}
