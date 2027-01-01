import type { AccountKind } from "../models/operation-draft.schema";
import { baseOf } from "./bases";
import type { AnyIntentRule } from "./intents";
import type { BasePart } from "./intents/intent.types";

type WithIntents = { kind?: { key: string; slice?: unknown }; intents?: Record<string, unknown> };

const ALL_PARTS: readonly BasePart[] = ["entry", "classification", "description", "account", "amount"];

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

/** As partes que uma intenção ativa adia, mesmo que outra as tenha trazido de volta: dá para deixá-las como estão. */
export const deferredParts = (draft: WithIntents, rules: readonly AnyIntentRule[]): ReadonlySet<BasePart> => new Set(activeRules(draft, rules).flatMap((rule) => rule.defers ?? []));

/** A intenção que traz de volta uma parte adiada: ligada quando a parte é preenchida, desligada quando fica vazia. */
export const restoringKey = (draft: WithIntents, part: BasePart, rules: readonly AnyIntentRule[]): string | undefined => {
    const deferring = activeRules(draft, rules).filter((rule) => rule.defers?.includes(part));
    return rules.find((rule) => rule.restores?.includes(part) && deferring.some(({ key }) => rule.requires?.includes(key)))?.key;
};

/** As fatias que deixam de valer quando a parte muda, já desligadas: a fatura escolhida era do outro cartão. */
export const resetDependents = (draft: WithIntents, part: BasePart, rules: readonly AnyIntentRule[]): Record<string, null> =>
    Object.fromEntries(activeRules(draft, rules).filter((rule) => rule.dependsOn?.includes(part)).map(({ key }) => [key, null]));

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

/** Por que a operação não aceita data depois de hoje, segundo a base ou a primeira intenção ativa que a recusa; `null` quando aceita. */
export const futureDateRefusal = (draft: WithIntents, rules: readonly AnyIntentRule[]): string | null =>
    baseOf(draft).refusesFutureDate ?? activeRules(draft, rules).find((rule) => rule.refusesFutureDate)?.refusesFutureDate ?? null;
