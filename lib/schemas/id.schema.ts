import { z } from "zod";

/** ID de entidade já numérico (entrada de action, contrato de leitura). Para `params` de rota, use `IdParamSchema`. */
export const idSchema = (message?: string) => z.number().int().positive(message);
