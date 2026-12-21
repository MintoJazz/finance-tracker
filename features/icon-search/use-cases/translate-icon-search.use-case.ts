import { normalizeIconSearchTerm, splitIconSearchTokens } from "@/domain/categories/core/icon-search-tokens";
import { success, type Result } from "@/types/result.types";

interface Deps {
    /** Traduz o termo (pt-BR) para termos em inglês; `null` quando o tradutor falha. */
    translate(term: string): Promise<string[] | null>;
    cache: Map<string, string[]>;
}

/**
 * Converte o termo de busca do seletor de ícones em tokens em inglês.
 * Falha do tradutor não é erro para o usuário: devolve os tokens do termo
 * original e não guarda no cache, para tentar de novo na próxima busca.
 */
export function makeTranslateIconSearch({ translate, cache }: Deps) {
    return async (query: string): Promise<Result<string[]>> => {
        const trimmed = query.trim();
        const cacheKey = normalizeIconSearchTerm(trimmed);
        if (!cacheKey) return success([]);

        const cached = cache.get(cacheKey);
        if (cached) return success(cached);

        const translated = await translate(trimmed);
        if (!translated) return success(splitIconSearchTokens([cacheKey]));

        const tokens = splitIconSearchTokens([cacheKey, ...translated]);
        cache.set(cacheKey, tokens);
        return success(tokens);
    };
}
