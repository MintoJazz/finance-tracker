import { Palette } from "lucide-react";
import { replacedParts } from "@/domain/operations/core/base-parts";
import { INTENT_RULES } from "@/domain/operations/core/intents";
import type { OperationExtension } from "@/domain/operations/ui/extension.types";

/**
 * A extensão de cor e ícone: sem etapa própria, liga as telas de aparência da classificação. Só aparece para quem
 * está criando uma categoria ou subcategoria. A regra é `core/intents/style-new-category`.
 */
export const styleNewCategoryExtension: OperationExtension<"STYLE_NEW_CATEGORY"> = {
    key: "STYLE_NEW_CATEGORY",
    flow: {
        addSteps: [],
        offerAt: ["classification"],
        offerWhen: (draft) => Boolean(draft.newCategory || draft.newSubcategory) && !replacedParts(draft, INTENT_RULES).has("classification"),
    },
    offer: { label: "Escolher cor e ícone", icon: Palette, description: "Sem ela, a categoria nova fica com a cor e o ícone padrão." },
    steps: {},
};
