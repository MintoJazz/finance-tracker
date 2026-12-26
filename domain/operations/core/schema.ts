import { z } from "zod";
import { CategoryClassificationBaseSchema, refineClassification } from "@/domain/categories/models/category-classification.schema";
import { BaseSliceSchema, OperationNatureSchema } from "../models/operation-draft.schema";
import type { AnyIntentRule } from "./intents";
import type { DraftShape } from "./intents/intent.types";

/** Chaves das fatias que o servidor ou o cliente mandaram sem a regra existir. */
const unknownKeyMessage = "Essa opção da operação não existe.";

/**
 * O schema do rascunho, montado a partir das regras: a base, a classificação e uma fatia opcional
 * por intenção. Valida de novo no servidor, com mensagens para o usuário.
 */
export function composeDraftSchema(rules: readonly AnyIntentRule[]) {
    const intentsShape = Object.fromEntries(rules.map((rule) => [rule.key, rule.slice.nullish()]));
    const byKey = new Map(rules.map((rule) => [rule.key, rule]));

    return z
        .object({
            nature: OperationNatureSchema,
            base: BaseSliceSchema,
            ...CategoryClassificationBaseSchema.shape,
            intents: z
                .strictObject(intentsShape, { error: (issue) => (issue.code === "unrecognized_keys" ? unknownKeyMessage : undefined) })
                .default({}),
        })
        .superRefine((draft, ctx) => {
            refineClassification(draft, ctx);

            if (draft.nature === "RECEIVE" && draft.base.accountKind === "CREDIT") {
                ctx.addIssue({ code: "custom", path: ["base", "accountKind"], message: "Cartão de crédito não é permitido em operações de recebimento." });
            }

            const intents = draft.intents as Record<string, unknown>;
            const active = Object.keys(intents).filter((key) => intents[key] != null);

            for (const key of active) {
                const rule = byKey.get(key);
                if (!rule) continue;
                const issue = (message: string, path: (string | number)[] = ["intents", key]) => ctx.addIssue({ code: "custom", path, message });

                for (const required of rule.requires ?? []) {
                    if (!active.includes(required)) issue(`Esta opção depende de "${required}".`);
                }
                for (const excluded of rule.excludes ?? []) {
                    if (active.includes(excluded)) issue(`Esta opção não pode ser usada junto com "${excluded}".`);
                }
                for (const found of rule.validate?.(draft as DraftShape, intents[key]) ?? []) issue(found.message, found.path);
            }
        });
}
