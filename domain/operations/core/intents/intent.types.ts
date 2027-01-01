import type { z } from "zod";
import type { CategoryClassificationValues } from "@/domain/categories/models/category-classification.schema";
import type { AccountKind, BaseSlice, OperationNature } from "../../models/operation-draft.schema";
import type { EntityRef, PlanNode, Pointers } from "../../models/operation-plan";

/** Um problema de validação, com o caminho a partir da raiz do rascunho. */
export type Issue = { path: (string | number)[]; message: string };

/** O que a base faz sozinha e uma intenção pode assumir: gravar o lançamento, classificar, descrever, pedir a conta. */
export type BasePart = "entry" | "classification" | "description" | "account";

/**
 * O rascunho como as regras o enxergam: as fatias das intenções são só `unknown`. Um campo de parte
 * substituída (descrição, classificação, conta) chega vazio.
 */
export type DraftShape = {
    kind?: { key: string; slice?: unknown };
    nature: OperationNature;
    base: BaseSlice;
    intents: Record<string, unknown>;
} & CategoryClassificationValues;

/** O que `plan` pode fazer: acrescentar um nó, ou mudar o `input` de um que já existe. */
export interface PlanContext {
    readonly draft: DraftShape;
    readonly pointers: Pointers;
    /** O que a base não usa ou uma intenção ativa assumiu. */
    readonly replaced: ReadonlySet<BasePart>;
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
    /** O que o endereço pode trazer para abrir com ela ligada; sem ele, ela não abre por endereço. */
    seed?: z.ZodType;
    /** As bases que a intenção complementa; sem isto, só o lançamento simples. */
    bases?: readonly string[];
    requires?: readonly string[];
    excludes?: readonly string[];
    implies?: readonly string[];
    /** Partes da base que a intenção assume. Quem substitui a classificação ou a conta substitui o lançamento também. */
    replaces?: readonly BasePart[];
    /** Partes que deixam de ser pedidas enquanto ela está ativa, a menos que outra intenção ativa as traga de volta. */
    defers?: readonly BasePart[];
    /** Partes adiadas que a intenção volta a pedir. */
    restores?: readonly BasePart[];
    /** Se já liga junto com a intenção que ela requer; sem isto, só pela pílula. */
    startsWith?(draft: Partial<DraftShape>): boolean;
    /** Partes da base que a intenção só ajusta: não convive com quem as substitui. */
    changes?: readonly BasePart[];
    /** A conta continua sendo perguntada, mas dá para seguir sem escolher. O plano recebe `pointers.account` vazio. */
    optionalAccount?: boolean;
    /** Se a intenção aceita o tipo de conta; sem ela, vale só a regra da base. */
    acceptsAccount?(kind: AccountKind, slice: S): boolean;
    /** A mensagem de quem não aceita data depois de hoje; sem ela, a operação pode ter data futura. */
    refusesFutureDate?: string;
    validate?(draft: DraftShape, slice: S): Issue[];
    plan?(ctx: PlanContext, slice: S): void;
}
