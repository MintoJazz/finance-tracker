import { z } from "zod";
import type { IntentRule } from "./intent.types";

export const ONE_TIME_NODE_ID = "createOneTime.agreement";

/** Nada próprio a guardar: nome, valor, data, meio de pagamento e categoria já estão no rascunho. */
export const CreateOneTimeSliceSchema = z.object({});
export type CreateOneTimeSlice = z.infer<typeof CreateOneTimeSliceSchema>;

/**
 * Acordo pontual: no lugar do lançamento, cria uma conta a pagar ou a receber de vencimento único. O meio
 * de pagamento é só a sugestão para quando for pago, por isso é opcional. A categoria também: sem
 * `CLASSIFY_ONE_TIME`, ela é pedida ao pagar, que é quando a conta é lançada (`DEC-039`).
 */
export const createOneTimeRule: IntentRule<"CREATE_ONE_TIME", CreateOneTimeSlice> = {
    key: "CREATE_ONE_TIME",
    slice: CreateOneTimeSliceSchema,
    seed: CreateOneTimeSliceSchema,
    initialSlice: () => ({}),
    replaces: ["entry"],
    defers: ["classification"],
    optionalAccount: true,
    plan: ({ draft: { nature, base }, pointers, addNode }) => {
        pointers.mainEntry = addNode({
            id: ONE_TIME_NODE_ID,
            action: "CREATE_ONE_TIME_AGREEMENT",
            input: { nature, name: base.description, amount: base.amount, dueDate: base.dueDate, accountKind: base.accountKind ?? null },
            refs: { ...(pointers.counterpart && { category: pointers.counterpart }), ...(pointers.account && { account: pointers.account }) },
        });
    },
};
