import { z } from "zod";
import { CategoryClassificationBaseSchema, refineClassification } from "@/domain/categories/models/category-classification.schema";
import { BaseSliceSchema, OperationNatureSchema } from "../models/operation-draft.schema";
import { acceptsAccount, activeRules, replacedParts, rulesConflict } from "./base-parts";
import type { AnyIntentRule } from "./intents";
import type { BasePart, DraftShape } from "./intents/intent.types";

/** Chaves das fatias que o servidor ou o cliente mandaram sem a regra existir. */
const unknownKeyMessage = "Essa opção da operação não existe.";

const IntentsEnvelopeSchema = z.object({ intents: z.record(z.string(), z.unknown()) });

/** A fatia base sem exigir o que uma intenção substitui; o que vier num campo substituído é descartado. */
function baseSliceFor(replaced: ReadonlySet<BasePart>) {
    return BaseSliceSchema.extend({
        ...(replaced.has("description") && { description: z.unknown().optional().transform(() => "") }),
        ...(replaced.has("account") && { accountId: z.unknown().optional().transform(() => undefined), accountKind: z.unknown().optional().transform(() => undefined) }),
    });
}

function draftSchemaFor(rules: readonly AnyIntentRule[], replaced: ReadonlySet<BasePart>) {
    const intentsShape = Object.fromEntries(rules.map((rule) => [rule.key, rule.slice.nullish()]));

    return z
        .object({
            nature: OperationNatureSchema,
            base: baseSliceFor(replaced),
            ...CategoryClassificationBaseSchema.shape,
            intents: z
                .strictObject(intentsShape, { error: (issue) => (issue.code === "unrecognized_keys" ? unknownKeyMessage : undefined) })
                .default({}),
        })
        .transform((draft) => (replaced.has("classification") ? { ...draft, categoryId: null, subcategoryId: null, newCategory: null, newSubcategory: null } : draft))
        .superRefine((parsed, ctx) => {
            const draft = parsed as DraftShape;
            if (!replaced.has("classification")) refineClassification(draft, ctx);

            const kind = draft.base.accountKind;
            if (!replaced.has("account") && !acceptsAccount(draft, kind, rules)) {
                const message =
                    draft.nature === "RECEIVE" && kind === "CREDIT"
                        ? "Cartão de crédito não é permitido em operações de recebimento."
                        : `${kind === "CREDIT" ? "Um cartão de crédito" : "Uma carteira"} não serve para esta operação. Escolha outra conta.`;
                ctx.addIssue({ code: "custom", path: ["base", "accountKind"], message });
            }

            const active = activeRules(draft, rules);
            for (const rule of active) {
                const issue = (message: string, path: (string | number)[] = ["intents", rule.key]) => ctx.addIssue({ code: "custom", path, message });

                for (const required of rule.requires ?? []) {
                    if (!active.some(({ key }) => key === required)) issue(`Esta opção depende de "${required}".`);
                }
                for (const other of active) {
                    if (rule.key < other.key && rulesConflict(rule, other)) issue(`Esta opção não pode ser usada junto com "${other.key}".`);
                }
                for (const found of rule.validate?.(draft, draft.intents[rule.key]) ?? []) issue(found.message, found.path);
            }
        });
}

/**
 * O schema do rascunho, montado a partir das regras: a base, a classificação e uma fatia opcional
 * por intenção. As partes que uma intenção ativa substitui deixam de ser exigidas. Valida de novo no
 * servidor, com mensagens para o usuário.
 */
export function composeDraftSchema(rules: readonly AnyIntentRule[]) {
    return z.unknown().transform((input, ctx): DraftShape => {
        const { data } = IntentsEnvelopeSchema.safeParse(input);
        const parsed = draftSchemaFor(rules, replacedParts(data ?? {}, rules)).safeParse(input);
        if (parsed.success) return parsed.data as DraftShape;

        for (const issue of parsed.error.issues) ctx.addIssue({ code: "custom", path: issue.path as (string | number)[], message: issue.message });
        return z.NEVER;
    });
}
