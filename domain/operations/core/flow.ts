import type { PartialBaseSlice } from "../models/operation-draft.schema";
import type { Pointers } from "../models/operation-plan";
import { deferredParts, replacedParts, rulesConflict, rulesOf } from "./base-parts";
import type { AnyIntentRule } from "./intents";
import type { BasePart, DraftShape } from "./intents/intent.types";
import { computePointers } from "./pointers";

/**
 * Um passo do fluxo: a posição fixa que ele ocupa entre os outros e, no passo base que só existe para
 * partes da base, quais são elas (sem nenhuma delas, o passo some). `covers` são os assuntos que ele reúne
 * numa tela: as intenções e a revisão falam do assunto, sem saber como cada base o agrupa. `requiredOnly` é o
 * passo que só pede o obrigatório: a parte adiada não o traz de volta, porque é opcional em outro.
 */
export type StepDecl = { id: string; order: number; parts?: readonly BasePart[]; covers?: readonly string[]; requiredOnly?: boolean };

/** O passo onde um assunto é preenchido: o que o reúne ou, sem nenhum, o que tem o nome dele. */
export const stepOf = (steps: readonly StepDecl[], subject: string): string => steps.find(({ covers }) => covers?.includes(subject))?.id ?? subject;

/** Rascunho em preenchimento, como o fluxo o lê. */
export type FlowDraft = Partial<Omit<DraftShape, "intents" | "base">> & {
    base?: PartialBaseSlice;
    /** Uma intenção desligada vale `null`. */
    intents?: Record<string, unknown>;
};

/** O que uma intenção declara sobre o fluxo: os passos que acrescenta, onde é oferecida e quando liga ou desliga sozinha. */
export type IntentFlow = {
    key: string;
    addSteps: StepDecl[];
    offerAt?: string[];
    offerWhen?: (draft: FlowDraft, pointers: Pointers) => boolean;
    autoActivateWhen?: (draft: FlowDraft, pointers: Pointers) => boolean;
    /** Aparece mesmo em conflito com outra ativa; ligar esta desliga a outra. */
    takesOver?: boolean;
};

export type Flow = {
    steps: StepDecl[];
    /** Chaves das intenções ativas. */
    active: string[];
    /** Partes da base que as intenções ativas substituem. */
    replaced: ReadonlySet<BasePart>;
    /** Partes adiadas por uma intenção ativa, preenchidas ou não. */
    deferred: ReadonlySet<BasePart>;
    /** Por passo, as intenções que aparecem como opção ali (ativas ou ativáveis). */
    offers: Record<string, string[]>;
};

export const activeKeys = (draft: FlowDraft): string[] =>
    Object.entries(draft.intents ?? {})
        .filter(([, slice]) => slice != null)
        .map(([key]) => key)
        .sort();

const conflictsWith = (rule: AnyIntentRule, active: readonly string[], rules: readonly AnyIntentRule[]): boolean =>
    rules.some((other) => other.key !== rule.key && active.includes(other.key) && rulesConflict(rule, other));

/**
 * Concilia as intenções com o rascunho até não haver mais nada a mudar: liga as implicadas e as
 * de ativação automática, desliga as que perderam um requisito, entraram em conflito ou deixaram de
 * ser oferecidas. Devolve o mapa de intenções novo (desligada = `null`) e se algo mudou.
 */
export function reconcileIntents(draft: FlowDraft, flows: readonly IntentFlow[], allRules: readonly AnyIntentRule[]): { intents: Record<string, unknown>; changed: boolean } {
    const rules = rulesOf(draft, allRules);
    const flowOf = (key: string) => flows.find((flow) => flow.key === key);
    let intents: Record<string, unknown> = { ...(draft.intents ?? {}) };
    let changed = false;

    for (let pass = 0; pass < 10; pass++) {
        const current = { ...draft, intents };
        const active = activeKeys(current);
        const pointers = computePointers(current);
        let touched = false;

        for (const rule of rules) {
            const isActive = active.includes(rule.key);
            const flow = flowOf(rule.key);
            const requiresMet = (rule.requires ?? []).every((key) => active.includes(key));
            const offered = flow?.offerWhen ? flow.offerWhen(current, pointers) : true;

            if (isActive && (!requiresMet || !offered)) {
                intents = { ...intents, [rule.key]: null };
                touched = true;
                break;
            }

            if (!isActive && requiresMet && offered && !conflictsWith(rule, active, rules)) {
                const implied = rules.some((other) => active.includes(other.key) && other.implies?.includes(rule.key));
                if (implied || flow?.autoActivateWhen?.(current, pointers)) {
                    intents = { ...intents, [rule.key]: rule.initialSlice?.(current as Partial<DraftShape>) ?? {} };
                    touched = true;
                    break;
                }
            }
        }

        if (!touched) break;
        changed = true;
    }

    return { intents, changed };
}

/**
 * As fatias que mudam ao tocar na opção: desliga a que está ativa ou liga a outra, com a fatia inicial, e
 * desliga as que não convivem com ela, e liga junto as que a completam e já têm o que precisam (`startsWith`). O que já foi preenchido na base não muda.
 */
export function toggleIntent(draft: FlowDraft, key: string, allRules: readonly AnyIntentRule[]): Record<string, unknown> {
    const active = activeKeys(draft);
    if (active.includes(key)) return { [key]: null };

    const rule = allRules.find((candidate) => candidate.key === key);
    const conflicting = rule ? active.filter((other) => conflictsWith(rule, [other], allRules)) : [];
    const sliceOf = (of?: AnyIntentRule) => of?.initialSlice?.(draft as Partial<DraftShape>) ?? {};
    const together = allRules.filter((other) => other.requires?.includes(key) && other.startsWith?.(draft as Partial<DraftShape>));
    return {
        ...Object.fromEntries(conflicting.map((other) => [other, null])),
        ...Object.fromEntries(together.map((other) => [other.key, sliceOf(other)])),
        [key]: sliceOf(rule),
    };
}

/**
 * O que ligar junto para o passo onde se está não sumir: a intenção que traz de volta a última parte dele. Quem liga
 * uma opção na tela do valor, sem ter digitado, continua nela. Vazio quando o passo fica ou ninguém o traz de volta.
 */
export function keepStepWith(draft: FlowDraft, key: string, step: StepDecl | undefined, allRules: readonly AnyIntentRule[]): Record<string, unknown> {
    const replaced = replacedParts(draft, allRules);
    if (!step?.parts?.every((part) => replaced.has(part))) return {};
    const last = step.parts.at(-1);
    const rule = allRules.find(({ requires, restores }) => requires?.includes(key) && last !== undefined && restores?.includes(last));
    return rule ? { [rule.key]: rule.initialSlice?.(draft as Partial<DraftShape>) ?? {} } : {};
}

/** Os passos ativos em ordem e as opções oferecidas em cada passo, para o rascunho atual. */
export function interpretFlow(draft: FlowDraft, baseSteps: readonly StepDecl[], flows: readonly IntentFlow[], allRules: readonly AnyIntentRule[]): Flow {
    const rules = rulesOf(draft, allRules);
    const active = activeKeys(draft).filter((key) => rules.some((rule) => rule.key === key));
    const pointers = computePointers(draft);
    const activeFlows = flows.filter((flow) => active.includes(flow.key));

    const replaced = replacedParts(draft, rules);
    const deferred = deferredParts(draft, rules);
    const isAsked = ({ parts, requiredOnly }: StepDecl) => !parts || parts.some((part) => !replaced.has(part) && !(requiredOnly && deferred.has(part)));
    const steps = new Map(baseSteps.filter(isAsked).map((step) => [step.id, step]));
    for (const flow of activeFlows) for (const step of flow.addSteps) steps.set(step.id, step);

    const offers: Record<string, string[]> = {};
    for (const flow of flows) {
        const rule = rules.find((r) => r.key === flow.key);
        const isActive = active.includes(flow.key);
        const available =
            isActive ||
            (!!rule &&
                (rule.requires ?? []).every((key) => active.includes(key)) &&
                (flow.takesOver || !conflictsWith(rule, active, rules)) &&
                (flow.offerWhen?.(draft, pointers) ?? true));
        if (!available) continue;
        for (const stepId of new Set((flow.offerAt ?? []).map((subject) => stepOf(baseSteps, subject)))) (offers[stepId] ??= []).push(flow.key);
    }

    return {
        steps: [...steps.values()].sort((a, b) => a.order - b.order || a.id.localeCompare(b.id)),
        active,
        replaced,
        deferred,
        offers,
    };
}
