import type { AccountKind } from "../models/operation-draft.schema";
import type { AnyIntentRule } from "./intents";
import type { BasePart } from "./intents/intent.types";

type WithIntents = { intents?: Record<string, unknown> };

/** As regras das intenções ativas (fatia presente), em ordem de chave. */
export const activeRules = (draft: WithIntents, rules: readonly AnyIntentRule[]): AnyIntentRule[] =>
    rules.filter((rule) => draft.intents?.[rule.key] != null).sort((a, b) => a.key.localeCompare(b.key));

/** As partes da base que alguma intenção ativa substitui: a base não as pede, não as mostra nem as grava. */
export const replacedParts = (draft: WithIntents, rules: readonly AnyIntentRule[]): ReadonlySet<BasePart> =>
    new Set(activeRules(draft, rules).flatMap((rule) => rule.replaces ?? []));

const touches = (rule: AnyIntentRule, part: BasePart) => !!rule.replaces?.includes(part) || !!rule.changes?.includes(part);

/** Duas intenções não convivem quando uma exclui a outra, ou quando uma substitui o que a outra usa. */
export const rulesConflict = (a: AnyIntentRule, b: AnyIntentRule): boolean =>
    !!a.excludes?.includes(b.key) ||
    !!b.excludes?.includes(a.key) ||
    !!a.replaces?.some((part) => touches(b, part)) ||
    !!b.replaces?.some((part) => touches(a, part));

/** Se o tipo de conta serve à operação: receber não aceita cartão, e cada intenção ativa pode restringir mais. */
export const acceptsAccount = (draft: WithIntents & { nature?: string }, kind: AccountKind, rules: readonly AnyIntentRule[]): boolean =>
    !(draft.nature === "RECEIVE" && kind === "CREDIT") &&
    activeRules(draft, rules).every((rule) => rule.acceptsAccount?.(kind, draft.intents?.[rule.key]) ?? true);

/** Por que a operação não aceita data depois de hoje, segundo a primeira intenção ativa que a recusa; `null` quando aceita. */
export const futureDateRefusal = (draft: WithIntents, rules: readonly AnyIntentRule[]): string | null =>
    activeRules(draft, rules).find((rule) => rule.refusesFutureDate)?.refusesFutureDate ?? null;
