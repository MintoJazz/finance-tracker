import type { AccountKind } from "../models/operation-draft.schema";
import { baseOf } from "./bases";
import type { AnyIntentRule } from "./intents";
import type { BasePart } from "./intents/intent.types";

type WithIntents = { kind?: { key: string; slice?: unknown }; intents?: Record<string, unknown> };

const ALL_PARTS: readonly BasePart[] = ["entry", "classification", "description", "account"];

/** As intenções que complementam a base do rascunho. */
export const rulesOf = (draft: WithIntents, rules: readonly AnyIntentRule[]): AnyIntentRule[] => rules.filter(({ bases = ["SIMPLE"] }) => bases.includes(baseOf(draft).key));

/** As regras das intenções ativas (fatia presente), em ordem de chave. */
export const activeRules = (draft: WithIntents, rules: readonly AnyIntentRule[]): AnyIntentRule[] =>
    rulesOf(draft, rules).filter((rule) => draft.intents?.[rule.key] != null).sort((a, b) => a.key.localeCompare(b.key));

const partsOf = (draft: WithIntents): readonly BasePart[] => {
    const { parts } = baseOf(draft);
    return typeof parts === "function" ? parts(draft.kind?.slice as never) : parts;
};

/** As partes que a base não usa e as que alguma intenção ativa substitui ou adia: a base não as pede, não as mostra nem as grava. */
export const replacedParts = (draft: WithIntents, rules: readonly AnyIntentRule[]): ReadonlySet<BasePart> => {
    const active = activeRules(draft, rules);
    const restored = active.flatMap((rule) => rule.restores ?? []);
    const deferred = active.flatMap((rule) => rule.defers ?? []).filter((part) => !restored.includes(part));
    return new Set([...ALL_PARTS.filter((part) => !partsOf(draft).includes(part)), ...active.flatMap((rule) => rule.replaces ?? []), ...deferred]);
};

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
    (baseOf(draft).acceptsAccount?.(kind, draft.kind?.slice) ?? true) &&
    activeRules(draft, rules).every((rule) => rule.acceptsAccount?.(kind, draft.intents?.[rule.key]) ?? true);

/** Se dá para seguir sem escolher a conta, segundo alguma intenção ativa. */
export const isAccountOptional = (draft: WithIntents, rules: readonly AnyIntentRule[]): boolean => activeRules(draft, rules).some((rule) => rule.optionalAccount);

/** Por que a operação não aceita data depois de hoje, segundo a base ou a primeira intenção ativa que a recusa; `null` quando aceita. */
export const futureDateRefusal = (draft: WithIntents, rules: readonly AnyIntentRule[]): string | null =>
    baseOf(draft).refusesFutureDate ?? activeRules(draft, rules).find((rule) => rule.refusesFutureDate)?.refusesFutureDate ?? null;
