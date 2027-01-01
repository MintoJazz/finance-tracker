import type { z } from "zod";

/** O que a tela diz quando a opção do valor está ligada e ele ficou zerado. */
export const AMOUNT_MISSING = "Informe o valor ou desligue a opção";

/** Com a opção ligada, o valor é exigido: zero é o mesmo que não ter valor (`DEC-042`). */
export function refineAmount({ hasAmount, amount }: { hasAmount: boolean; amount: number }, ctx: z.RefinementCtx) {
    if (hasAmount && amount <= 0) ctx.addIssue({ code: "custom", path: ["amount"], message: AMOUNT_MISSING });
}
