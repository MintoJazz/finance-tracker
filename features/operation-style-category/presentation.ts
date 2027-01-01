import { APPEARANCE_OPTION, isCreatingCategory } from "@/domain/categories/ui/blocks/category-classification/optional-appearance";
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
        offerWhen: (draft) => isCreatingCategory(draft) && !replacedParts(draft, INTENT_RULES).has("classification"),
    },
    offer: { ...APPEARANCE_OPTION, isMobileOnly: true },
    steps: {},
};
