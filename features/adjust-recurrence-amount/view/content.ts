import {
    AmountAdjustmentDetailsSchema,
    AmountAdjustmentSchema,
} from "@/domain/agreements/models/amount-adjustment.schema";
import { amountAdjustFields } from "@/domain/agreements/ui/components/amount-fields";

const fields = amountAdjustFields("Novo valor");

export const recurrenceAmountContent = (name: string) => ({
    title: "Ajustar valor",
    description: `Ajuste o valor de ${name}. Defina quando começa a valer.`,
    stepTitle: "Valores",
    schema: AmountAdjustmentSchema,
    detailsSchema: AmountAdjustmentDetailsSchema,
    fields,
});
