const TIMEOUT_MS = 3000;

/**
 * Tradutor pt → en pela API pública do Google Translate (`client=gtx`):
 * tradução direta (`dt=t`, em `data[0]`) e sinônimos do dicionário (`dt=bd`, em `data[1]`).
 */
export class GoogleIconTranslator {
  /** `null` em falha de rede, timeout ou resposta de erro: a busca segue com o termo original. */
  async translate(term: string): Promise<string[] | null> {
    try {
      return await this.request(term);
    } catch (error) {
      console.error("[GoogleIconTranslator] Falha ao traduzir termo:", error);
      return null;
    }
  }

  private async request(term: string): Promise<string[]> {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=pt&tl=en&dt=t&dt=bd&q=${encodeURIComponent(term)}`;

    const response = await fetch(url, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "force-cache",
    });

    if (!response.ok) {
      throw new Error(`Google Translate respondeu ${response.status}`);
    }

    return extractTerms(await response.json());
  }
}

function extractTerms(data: unknown): string[] {
  const terms: string[] = [];
  if (!Array.isArray(data)) return terms;

  if (Array.isArray(data[0])) {
    for (const segment of data[0]) {
      if (Array.isArray(segment) && typeof segment[0] === "string") {
        terms.push(segment[0]);
      }
    }
  }

  if (Array.isArray(data[1])) {
    for (const posEntry of data[1]) {
      if (Array.isArray(posEntry) && Array.isArray(posEntry[1])) {
        for (const synonym of posEntry[1]) {
          if (typeof synonym === "string") {
            terms.push(synonym);
          }
        }
      }
    }
  }

  return terms;
}
