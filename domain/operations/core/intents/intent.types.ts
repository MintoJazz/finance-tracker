import type { z } from "zod";
import type { CategoryClassificationValues } from "@/domain/categories/models/category-classification.schema";
import type { BaseSlice, OperationNature } from "../../models/operation-draft.schema";
import type { EntityRef, PlanNode, Pointers } from "../../models/operation-plan";

/** Um problema de validação, com o caminho a partir da raiz do rascunho. */
export type Issue = { path: (string | number)[]; message: string };

/** O rascunho como as regras o enxergam: as fatias das intenções são só `unknown`. */
export type DraftShape = {
    nature: OperationNature;
    base: BaseSlice;
    intents: Record<string, unknown>;
} & CategoryClassificationValues;

/** O que `plan` pode fazer: acrescentar um nó, ou mudar o `input` de um que já existe. */
export interface PlanContext {
    readonly draft: DraftShape;
    readonly pointers: Pointers;
    addNode(node: PlanNode): EntityRef;
    updateInput(nodeId: string, patch: Record<string, unknown>): void;
}

/**
 * A regra de uma intenção: o que ela é para o negócio, sem texto de tela, ícone nem passo.
 * Uma regra não importa outra: elas só se conhecem por `requires`, `excludes` e `implies`.
 */
export interface IntentRule<K extends string = string, S = unknown> {
    key: K;
    /** A fatia no rascunho; de preferência o schema do dono (`DEC-031`). */
    slice: z.ZodType<S>;
    initialSlice?(draft: Partial<DraftShape>): S;
    requires?: readonly string[];
    excludes?: readonly string[];
    implies?: readonly string[];
    validate?(draft: DraftShape, slice: S): Issue[];
    plan?(ctx: PlanContext, slice: S): void;
}
