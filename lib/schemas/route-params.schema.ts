import { z } from "zod";

const POSITIVE_INT_REGEX = /^[1-9]\d*$/;

export const DEFAULT_PAGE = 1;
export const DEFAULT_PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 100;

const PositiveIntStringSchema = z
  .string()
  .regex(POSITIVE_INT_REGEX, "Identificador inválido")
  .transform(Number)
  .refine((value) => Number.isSafeInteger(value) && value > 0, "Identificador inválido");

/**
 * Schema reutilizável (via `.extend()`) para `params` de rotas dinâmicas com `[id]`.
 * Aceita apenas strings de inteiros positivos seguros (sem zeros à esquerda, espaços ou decimais).
 */
export const IdParamSchema = z.object({
  id: PositiveIntStringSchema,
});

export type IdParam = z.infer<typeof IdParamSchema>;

const PositiveIntInputSchema = z.union([
  z.number().int(),
  z
    .string()
    .trim()
    .regex(POSITIVE_INT_REGEX)
    .transform(Number)
    .refine((value) => Number.isSafeInteger(value)),
]);

/**
 * Schema reutilizável (via `.extend()`) para parâmetros de paginação em `searchParams`.
 * Aplica defaults seguros (`page = 1`, `pageSize = 10`, limite máximo `100`) em ausência ou valor inválido.
 */
export const PaginationSearchParamsSchema = z.object({
  page: PositiveIntInputSchema.pipe(z.number().int().min(1)).catch(DEFAULT_PAGE),
  pageSize: PositiveIntInputSchema.pipe(
    z.number().int().min(1).max(MAX_PAGE_SIZE),
  ).catch(DEFAULT_PAGE_SIZE),
});

export type PaginationSearchParams = z.infer<typeof PaginationSearchParamsSchema>;
