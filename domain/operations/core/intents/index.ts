import type { z } from "zod";
import { alreadyInInvoiceTotalRule } from "./already-in-invoice-total";
import { chooseCardInvoiceRule } from "./choose-card-invoice";
import { classifyOneTimeRule } from "./classify-one-time";
import { createOneTimeRule } from "./create-one-time";
import { setOneTimeAmountRule } from "./set-one-time-amount";
import { styleNewCategoryRule } from "./style-new-category";
import { suggestPaymentMethodRule } from "./suggest-payment-method";
import type { IntentRule } from "./intent.types";

/** O registro das intenções: uma intenção nova é uma linha aqui. Os tipos nascem daqui. */
export const INTENT_RULES = [chooseCardInvoiceRule, alreadyInInvoiceTotalRule, createOneTimeRule, classifyOneTimeRule, suggestPaymentMethodRule, setOneTimeAmountRule, styleNewCategoryRule] as const;

export type IntentKey = (typeof INTENT_RULES)[number]["key"];

/** Uma fatia por intenção; a que está presente é a intenção ativa. */
export type IntentSlices = {
    [R in (typeof INTENT_RULES)[number] as R["key"]]?: z.infer<R["slice"]>;
};

/** Uma regra qualquer do registro; os métodos são bivariantes, então cada regra cabe aqui. */
export type AnyIntentRule = IntentRule<string, unknown>;

export type { ChooseCardInvoiceSlice } from "./choose-card-invoice";
export type { CreateOneTimeSlice } from "./create-one-time";
export type { BasePart, DraftShape, Issue, IntentRule, PlanContext } from "./intent.types";
