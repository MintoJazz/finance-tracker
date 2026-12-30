import type { z } from "zod";
import { chooseCardInvoiceRule } from "./choose-card-invoice";
import type { IntentRule } from "./intent.types";
import { payCycleRule } from "./pay-cycle";

/** O registro das intenções: uma intenção nova é uma linha aqui. Os tipos nascem daqui. */
export const INTENT_RULES = [chooseCardInvoiceRule, payCycleRule] as const;

export type IntentKey = (typeof INTENT_RULES)[number]["key"];

/** Uma fatia por intenção; a que está presente é a intenção ativa. */
export type IntentSlices = {
    [R in (typeof INTENT_RULES)[number] as R["key"]]?: z.infer<R["slice"]>;
};

/** Uma regra qualquer do registro; os métodos são bivariantes, então cada regra cabe aqui. */
export type AnyIntentRule = IntentRule<string, unknown>;

export type { ChooseCardInvoiceSlice } from "./choose-card-invoice";
export type { BasePart, DraftShape, Issue, IntentRule, PlanContext } from "./intent.types";
