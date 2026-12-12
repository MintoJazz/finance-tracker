import { z } from "zod"
import { EntityOptionSchema } from "@/types/entity.types"
import { SubcategoryOptionSchema } from "@/modules/categories/models/category.schema"
import { CustodyBalanceTypeSchema } from "./operation-seed.schema"

/**
 * Meio de pagamento (carteira ou cartão): formato próprio deste seletor, montado a partir dos
 * resumos de cada módulo (DIR-ARQ-015).
 */
export const CustodyOptionSchema = EntityOptionSchema.extend({
  type: CustodyBalanceTypeSchema,
  subtitle: z.string(),
  /** Saldo da carteira ou limite disponível do cartão, em centavos. */
  balanceCents: z.number().int(),
})
export type CustodyOption = z.infer<typeof CustodyOptionSchema>

/**
 * Agregado com as opções base fornecidas ao Wizard de Operações
 */
export const OperationOptionsSchema = z.object({
  custodies: z.array(CustodyOptionSchema),
  categories: z.array(EntityOptionSchema),
  subcategories: z.array(SubcategoryOptionSchema),
})
export type OperationOptions = z.infer<typeof OperationOptionsSchema>
