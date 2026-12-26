import { resolveCategorySelection } from "@/domain/categories/core/resolve-category-selection";
import type { OperationOptions } from "../models/operation-options.schema";
import type { OperationSeed } from "../models/operation-seed.schema";
import type { FlowDraft } from "./flow";

/**
 * O rascunho de abertura a partir do que a tela de origem pré-preencheu. A data de hoje chega de
 * fora, no dia local de quem abre (`DIR-ARQ-002`): o core não lê o relógio.
 */
export function buildInitialDraft(seed: OperationSeed, options: OperationOptions, today: string): FlowDraft {
    const account = seed.accountId ? options.accounts.find((a) => a.id === seed.accountId) : undefined;
    const selection = resolveCategorySelection(seed.subcategoryId ?? seed.categoryId ?? null, options);

    return {
        nature: seed.nature ?? "PAY",
        base: {
            // O tipo da conta vem da opção; o do seed só vale quando a conta não está nas opções.
            accountId: account?.id ?? seed.accountId,
            accountKind: account?.kind ?? seed.accountKind,
            amount: seed.amount,
            dueDate: seed.dueDate ?? today,
            description: seed.description ?? "",
        },
        categoryId: selection.categoryId,
        subcategoryId: selection.subcategoryId,
        newCategory: null,
        newSubcategory: null,
        intents: {},
    };
}
