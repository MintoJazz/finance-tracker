import { z } from "zod";
import type { IntentRule } from "./intent.types";

const StyleNewCategorySliceSchema = z.object({});

/**
 * Escolher a cor e o ícone da categoria que está sendo criada. Sem ela, valem os do rascunho: a cor e o ícone
 * padrão, e a subcategoria com a cor da categoria. Só muda o que é pedido; quem cria a categoria é a base.
 */
export const styleNewCategoryRule: IntentRule<"STYLE_NEW_CATEGORY", z.infer<typeof StyleNewCategorySliceSchema>> = {
    key: "STYLE_NEW_CATEGORY",
    slice: StyleNewCategorySliceSchema,
    initialSlice: () => ({}),
    bases: ["SIMPLE", "PAY_CYCLE"],
    changes: ["classification"],
};
