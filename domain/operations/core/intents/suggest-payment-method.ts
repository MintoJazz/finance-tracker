import { z } from "zod";
import type { IntentRule } from "./intent.types";

const SuggestPaymentMethodSliceSchema = z.object({});

/**
 * Sugerir já o meio de pagamento do acordo pontual. Ligada, a conta volta a ser pedida; quem já tinha
 * escolhido uma antes de virar pontual não a perde.
 */
export const suggestPaymentMethodRule: IntentRule<"SUGGEST_PAYMENT_METHOD", z.infer<typeof SuggestPaymentMethodSliceSchema>> = {
    key: "SUGGEST_PAYMENT_METHOD",
    slice: SuggestPaymentMethodSliceSchema,
    initialSlice: () => ({}),
    requires: ["CREATE_ONE_TIME"],
    restores: ["account"],
    changes: ["account"],
    startsWith: ({ base }) => base?.accountId != null,
};
