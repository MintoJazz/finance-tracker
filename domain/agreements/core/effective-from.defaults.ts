import type { EffectiveFromValues } from "../models/effective-from.schema";

/** Valor inicial do "quando começa a valer" nos formulários de ajuste. */
export const DEFAULT_EFFECTIVE_FROM: EffectiveFromValues = {
    effectiveMode: "NEXT_CYCLE",
    effectiveFrom: null,
};
