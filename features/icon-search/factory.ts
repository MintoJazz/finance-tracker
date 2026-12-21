import "server-only";
import { iconTranslator } from "@/domain/categories/infra/instances";
import { makeTranslateIconSearch } from "./use-cases/translate-icon-search.use-case";

export const translateIconSearch = makeTranslateIconSearch({
    translate: (term) => iconTranslator.translate(term),
    /** Cache em memória do processo, compartilhado entre requisições. */
    cache: new Map<string, string[]>(),
});
