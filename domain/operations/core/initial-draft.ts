import { resolveCategorySelection } from "@/domain/categories/core/resolve-category-selection";
import type { OperationOptions } from "../models/operation-options.schema";
import type { OperationSeed } from "../models/operation-seed.schema";
import { acceptsAccount, replacedParts } from "./base-parts";
import type { FlowDraft } from "./flow";
import type { AnyIntentRule } from "./intents";

/**
 * O rascunho de abertura a partir do que a tela de origem pré-preencheu. A data de hoje chega de
 * fora, no dia local de quem abre (`DIR-ARQ-002`): o core não lê o relógio. A intenção do seed já nasce
 * ligada, sem a classificação e a conta que ela substitui e sem uma conta que ela não aceita.
 */
export function buildInitialDraft(seed: OperationSeed, options: OperationOptions, today: string, rules: readonly AnyIntentRule[]): FlowDraft {
    const nature = seed.nature ?? "PAY";
    const intents = seed.intent ? { [seed.intent.key]: seed.intent.slice } : {};
    const replaced = replacedParts({ intents }, rules);

    const account = seed.accountId ? options.accounts.find((a) => a.id === seed.accountId) : undefined;
    // O tipo da conta vem da opção; o do seed só vale quando a conta não está nas opções.
    const accountKind = account?.kind ?? seed.accountKind;
    const usesAccount = !replaced.has("account") && (!accountKind || acceptsAccount({ nature, intents }, accountKind, rules));
    const selection = resolveCategorySelection(replaced.has("classification") ? null : (seed.subcategoryId ?? seed.categoryId ?? null), options);

    return {
        nature,
        base: {
            accountId: usesAccount ? (account?.id ?? seed.accountId) : undefined,
            accountKind: usesAccount ? accountKind : undefined,
            amount: seed.amount,
            dueDate: seed.dueDate ?? today,
            // Mesmo quando a intenção assume a descrição, a que veio serve para ela mostrar na revisão.
            description: seed.description ?? "",
        },
        categoryId: selection.categoryId,
        subcategoryId: selection.subcategoryId,
        newCategory: null,
        newSubcategory: null,
        intents,
    };
}
