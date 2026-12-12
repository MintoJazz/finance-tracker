import { z } from "zod"

/**
 * Identidade comum a toda entidade de domínio (DIR-ARQ-015): responde "quem é?".
 * Usada em referências a outra entidade (DIR-ARQ-016) e em seletores que só mostram identidade.
 *
 * É fechada: precisou de mais um campo (saldo, limite, vencimento), use o `XSummary` da entidade.
 */
export const EntityOptionSchema = z.object({
  id: z.number().int().positive(),
  name: z.string().min(1),
  /** Aparência efetiva, resolvida pelo módulo dono; nula quando não há nenhuma. */
  icon: z.string().nullable(),
  color: z.string().nullable(),
})

export type EntityOption = z.infer<typeof EntityOptionSchema>
