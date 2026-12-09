/** Remove acentos, baixa a caixa e troca pontuação por espaço. */
export function normalizeIconSearchTerm(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .trim();
}

/**
 * Converte termos livres em tokens de busca: cada termo normalizado sem espaços
 * e cada palavra com 2 ou mais caracteres, sem repetição.
 */
export function splitIconSearchTokens(terms: string[]): string[] {
  const set = new Set<string>();
  for (const raw of terms) {
    const norm = normalizeIconSearchTerm(raw);
    if (!norm) continue;
    set.add(norm.replace(/\s+/g, ""));
    for (const part of norm.split(/[\s-]+/)) {
      if (part.length >= 2) {
        set.add(part);
      }
    }
  }
  return Array.from(set);
}
