import { z } from "zod";
import type { IntentRule } from "./intent.types";

const SetOneTimeAmountSliceSchema = z.object({});

/**
 * Dizer já o valor do acordo pontual. Ligada, o valor volta a ser pedido; quem já tinha digitado um antes de
 * virar pontual não o perde.
 */
export const setOneTimeAmountRule: IntentRule<"SET_ONE_TIME_AMOUNT", z.infer<typeof SetOneTimeAmountSliceSchema>> = {
    key: "SET_ONE_TIME_AMOUNT",
    slice: SetOneTimeAmountSliceSchema,
    initialSlice: () => ({}),
    requires: ["CREATE_ONE_TIME"],
    restores: ["amount"],
    changes: ["amount"],
    startsWith: ({ base }) => (base?.amount ?? 0) > 0,
};
