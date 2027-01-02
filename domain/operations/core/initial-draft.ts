import { resolveCategorySelection } from "@/domain/categories/core/resolve-category-selection";
import type { OperationOptions } from "../models/operation-options.schema";
import type { OperationSeed } from "../models/operation-seed.schema";
import { acceptsAccount, replacedParts, rulesOf } from "./base-parts";
import type { FlowDraft } from "./flow";
import type { AnyIntentRule } from "./intents";

/**
 * O rascunho de abertura a partir do que a tela de origem pré-preencheu. A data de hoje chega de
 * fora, no dia local de quem abre (`DIR-ARQ-002`): o core não lê o relógio. A base do seed
 * já vem escolhida, sem a classificação que ela não usa e sem uma conta que ela não aceita. As intenções do
 * seed nascem ligadas, se complementam essa base.
 */
export function buildInitialDraft(seed: OperationSeed, options: OperationOptions, today: string, rules: readonly AnyIntentRule[]): FlowDraft {
    const nature = seed.nature ?? "PAY";
    const { kind } = seed;
    const known = rulesOf({ kind }, rules).map(({ key }) => key);
    const intents = Object.fromEntries((seed.intents ?? []).filter(({ key }) => known.includes(key)).map(({ key, slice }) => [key, slice]));
    const replaced = replacedParts({ kind, intents }, rules);

    const account = seed.accountId ? options.accounts.find((a) => a.id === seed.accountId) : undefined;
    // O tipo da conta vem da opção; o do seed só vale quando a conta não está nas opções.
    const accountKind = account?.kind ?? seed.accountKind;
    const usesAccount = !replaced.has("account") && (!accountKind || acceptsAccount({ nature, kind, intents }, accountKind, rules));
    const selection = resolveCategorySelection(replaced.has("classification") ? null : (seed.subcategoryId ?? seed.categoryId ?? null), options);

    return {
        ...(kind && { kind }),
        nature,
        base: {
            accountId: usesAccount ? (account?.id ?? seed.accountId) : undefined,
            accountKind: usesAccount ? accountKind : undefined,
            amount: seed.amount,
            dueDate: seed.dueDate ?? today,
            // Mesmo quando a base não pede a descrição, a que veio serve para ela mostrar na revisão.
            description: seed.description ?? "",
        },
        categoryId: selection.categoryId,
        subcategoryId: selection.subcategoryId,
        newCategory: null,
        newSubcategory: null,
        intents,
    };
}
