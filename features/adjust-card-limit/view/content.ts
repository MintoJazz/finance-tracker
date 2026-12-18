import { AmountAdjustmentDetailsSchema, AmountAdjustmentSchema } from "@/domain/agreements/models/amount-adjustment.schema";
import { amountAdjustFields } from "@/domain/agreements/ui/components/amount-fields";

const fields = amountAdjustFields("Novo limite");

export const cardLimitContent = (name: string) => ({
  title: "Ajustar limite",
  description: `Ajuste o limite de ${name}. Defina quando começa a valer.`,
  stepTitle: "Limite",
  schema: AmountAdjustmentSchema,
  detailsSchema: AmountAdjustmentDetailsSchema,
  fields,
});
