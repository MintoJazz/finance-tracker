import type { z } from "zod";
import type { OperationBase } from "./base.types";
import { payCycleBase } from "./pay-cycle";
import { simpleBase } from "./simple";

/** O registro das bases: uma base nova é uma linha aqui. */
export const OPERATION_BASES = [simpleBase, payCycleBase] as const;

export type BaseKey = (typeof OPERATION_BASES)[number]["key"];

/** De que base a operação partiu, com o que é só dela. Ausente é o lançamento simples. */
export type OperationKind = { [B in (typeof OPERATION_BASES)[number] as B["key"]]: { key: B["key"]; slice?: z.infer<B["slice"]> } }[BaseKey];

export type AnyOperationBase = OperationBase<string, unknown>;

export const findBase = (key: string | undefined, bases: readonly AnyOperationBase[] = OPERATION_BASES as readonly AnyOperationBase[]): AnyOperationBase | undefined =>
    bases.find((base) => base.key === (key ?? simpleBase.key));

/** A base do rascunho; quem recusa a que não existe é o schema. */
export const baseOf = (draft: { kind?: { key: string } }): AnyOperationBase => findBase(draft.kind?.key) ?? (simpleBase as AnyOperationBase);

export type { OperationBase } from "./base.types";
