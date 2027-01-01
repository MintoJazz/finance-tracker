import type { WizardStep } from "@/components/wizard";
import {
  CategoryStepSchema,
  NewCategoryStepSchema,
  NewSubcategoryStepSchema,
  OptionalCategoryStepSchema,
  SubcategoryStepSchema,
  type CategoryClassificationValues,
} from "@/domain/categories/models/category-classification.schema";
import type { SearchTokens } from "./category-appearance-fields";
import type { CategoryOptions } from "@/domain/categories/models/category.schema";
import {
  createCategoryPickerField,
  createNewCategoryField,
  createNewSubcategoryField,
  createSubcategoryPickerField,
} from "./classification-fields";

type Step = WizardStep<CategoryClassificationValues>;

export const OPTIONAL_CATEGORY_HINT = "Opcional: sem categoria, ela é pedida ao pagar.";

/** Mobile: escolhe a categoria (filtro da subcategoria) ou cria uma nova; opcional, dá para seguir sem. */
export function createCategoryStep(options: CategoryOptions, isOptional = false): Step {
  return {
    id: "category",
    title: "Categoria",
    description: isOptional ? OPTIONAL_CATEGORY_HINT : undefined,
    schema: isOptional ? OptionalCategoryStepSchema : CategoryStepSchema,
    fields: [createCategoryPickerField(options)],
  };
}

/**
 * Mobile: com categoria nova não há subcategorias existentes, então o passo é pulado; também quando a
 * classificação é opcional e nenhuma categoria foi escolhida.
 */
export function createSubcategoryStep(options: CategoryOptions, isOptional = false): Step {
  return {
    id: "subcategory",
    title: "Subcategoria",
    when: (data) => !data.newCategory && !(isOptional && data.categoryId == null),
    schema: SubcategoryStepSchema,
    fields: [createSubcategoryPickerField(options)],
  };
}

/** Desktop: nome, cor e ícone da categoria nova numa tela só. */
export function createNewCategoryStep(searchTokens: SearchTokens): Step {
  return {
    id: "newCategory",
    title: "Nova categoria",
    description: "Defina o nome, a cor e o ícone da categoria.",
    when: (data) => !!data.newCategory,
    schema: NewCategoryStepSchema,
    fields: [createNewCategoryField(searchTokens)],
  };
}

/** Desktop: nome, cor e ícone da subcategoria nova numa tela só. */
export function createNewSubcategoryStep(
  options: CategoryOptions,
  searchTokens: SearchTokens
): Step {
  return {
    id: "newSubcategory",
    title: "Nova subcategoria",
    description: "Defina o nome, a cor e o ícone da subcategoria.",
    when: (data) => !!data.newSubcategory,
    schema: NewSubcategoryStepSchema,
    fields: [createNewSubcategoryField(options, searchTokens)],
  };
}
