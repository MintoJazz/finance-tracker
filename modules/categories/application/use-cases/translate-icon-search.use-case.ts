import { success, type Result } from "@/types/result.types";
import type { IIconTranslator } from "../interfaces/icon-translator.interface";
import { normalizeIconSearchTerm, splitIconSearchTokens } from "@/domain/categories/core/icon-search-tokens";

export interface TranslateIconSearchInput {
  query: string;
}

/**
 * Converte o termo de busca do seletor de ícones em tokens em inglês.
 * Falha do tradutor não é erro para o usuário: devolve os tokens do termo
 * original e não guarda no cache, para tentar de novo na próxima busca.
 */
export class TranslateIconSearchUseCase {
  constructor(
    private readonly translator: IIconTranslator,
    private readonly cache: Map<string, string[]>,
  ) {}

  async execute({ query }: TranslateIconSearchInput): Promise<Result<string[]>> {
    const trimmed = query.trim();
    const cacheKey = normalizeIconSearchTerm(trimmed);
    if (!cacheKey) {
      return success([]);
    }

    const cached = this.cache.get(cacheKey);
    if (cached) {
      return success(cached);
    }

    try {
      const translated = await this.translator.translate(trimmed);
      const tokens = splitIconSearchTokens([cacheKey, ...translated]);
      this.cache.set(cacheKey, tokens);
      return success(tokens);
    } catch (error) {
      console.error("[TranslateIconSearchUseCase] Falha ao traduzir termo:", error);
      return success(splitIconSearchTokens([cacheKey]));
    }
  }
}
