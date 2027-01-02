import { z } from "zod";

/** O que encerrar o parcelamento faz com as parcelas, para a confirmação. */
export const InstallmentClosePreviewSchema = z.object({
    /** As que ficam, já com as pagas em parte. */
    keptCount: z.number().int().nonnegative(),
    /** Das que ficam, as que passam a valer só o que já foi pago. */
    partialCount: z.number().int().nonnegative(),
    cancelledCount: z.number().int().nonnegative(),
    /** Das canceladas, as que já venceram. */
    overdueCount: z.number().int().nonnegative(),
});

export type InstallmentClosePreview = z.infer<typeof InstallmentClosePreviewSchema>;
