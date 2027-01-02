import { z } from "zod";

/** E-mail digitado: sem espaços e em minúsculas, como fica gravado. */
export const EmailSchema = z.string().trim().toLowerCase().max(254, "E-mail inválido").email("Informe um e-mail válido");
