import {
    AmountAdjustmentDetailsSchema,
    AmountAdjustmentSchema,
} from "@/domain/agreements/models/amount-adjustment.schema";
import { amountAdjustFields } from "@/domain/agreements/ui/components/amount-fields";

const fields = amountAdjustFields("Novo valor", "Com R$ 0,00, a recorrência fica sem valor definido, e ele é informado em cada pagamento.");

export const recurrenceAmountContent = (name: string) => ({
    title: "Ajustar valor",
    description: `Ajuste o valor de ${name}. Defina quando começa a valer.`,
    stepTitle: "Valores",
    schema: AmountAdjustmentSchema,
    detailsSchema: AmountAdjustmentDetailsSchema,
    fields,
});
