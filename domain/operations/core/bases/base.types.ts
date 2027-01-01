import type { z } from "zod";
import type { AccountKind } from "../../models/operation-draft.schema";
import type { BasePart, PlanContext } from "../intents/intent.types";

/**
 * De onde uma operação parte: o que ela pede e o que grava. As intenções complementam uma base; elas
 * dizem em quais entram (`IntentRule.bases`). Toda base tem valor e data.
 */
export interface OperationBase<K extends string = string, S = unknown> {
    key: K;
    /** O que só esta base guarda no rascunho (`kind.slice`). */
    slice: z.ZodType<S>;
    /** O que o endereço pode trazer para abrir nesta base; sem ele, ela não abre por endereço. */
    seed?: z.ZodType;
    /** As partes comuns que a base usa. As outras não são pedidas, mostradas nem gravadas. Podem depender da fatia, ainda não conferida. */
    parts: readonly BasePart[] | ((slice: Partial<S> | undefined) => readonly BasePart[]);
    acceptsAccount?(kind: AccountKind, slice: S): boolean;
    refusesFutureDate?: string;
    plan(ctx: PlanContext, slice: S): void;
}
