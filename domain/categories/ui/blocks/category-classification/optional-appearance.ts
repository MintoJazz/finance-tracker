import { Palette } from "lucide-react";
import type { WizardOption } from "@/components/wizard";

/** A opção ligada na tela. Não vai ao servidor: só diz se as telas de cor e ícone aparecem. */
const KEY = "hasAppearance";

export const isAppearanceOn = (data: object): boolean => Boolean((data as Record<string, unknown>)[KEY]);

/** Há uma categoria ou subcategoria sendo criada, e a categoria é pedida. */
export const isCreatingCategory = (data: { hasCategory?: unknown; newCategory?: unknown; newSubcategory?: unknown }): boolean =>
    data.hasCategory !== false && Boolean(data.newCategory || data.newSubcategory);

/** A opção de escolher a cor e o ícone do que se está criando, com o mesmo texto em todo formulário. */
export const APPEARANCE_OPTION = {
    key: KEY,
    label: "Escolher cor e ícone",
    icon: Palette,
    description: "Sem ela, a categoria nova fica com a cor e o ícone padrão.",
    at: ["main", "category", "subcategory", ...["newCategory", "newSubcategory"].flatMap((id) => [id, `${id}.name`, `${id}.color`, `${id}.icon`])],
    when: isCreatingCategory,
    returnTo: "category",
} satisfies WizardOption;
