import z from "zod";
import {
  CategoryFormSchema,
  DEFAULT_CATEGORY_COLOR,
  DEFAULT_CATEGORY_ICON,
} from "./category.schema";

/**
 * Classificação (categoria + subcategoria, existentes ou novas) usada por quem precisa
 * categorizar algo: o vínculo real é a subcategoria; a categoria só filtra a lista ou serve
 * de pai quando a subcategoria é nova.
 */

/** Categoria/subcategoria a ser criada junto com a entidade que a classifica. */
export const CategoryDraftSchema = CategoryFormSchema.pick({
  name: true,
  color: true,
  icon: true,
});

export type CategoryDraft = z.infer<typeof CategoryDraftSchema>;

export function createCategoryDraft(
  name: string,
  color?: string | null
): CategoryDraft {
  return {
    name,
    color: color ?? DEFAULT_CATEGORY_COLOR,
    icon: DEFAULT_CATEGORY_ICON,
  };
}

/** Campos de classificação (categoria/subcategoria). */
export const CategoryClassificationBaseSchema = z.object({
  categoryId: z.number().int().positive().nullable().optional(),
  newCategory: CategoryDraftSchema.nullable().optional(),
  subcategoryId: z.number().int().positive().nullable().optional(),
  newSubcategory: CategoryDraftSchema.nullable().optional(),
});

export type CategoryClassificationValues = z.infer<
  typeof CategoryClassificationBaseSchema
>;

export function refineClassification(
  data: CategoryClassificationValues,
  ctx: z.RefinementCtx
) {
  const issue = (path: keyof CategoryClassificationValues, message: string) =>
    ctx.addIssue({ code: "custom", path: [path], message });

  const hasSub = data.subcategoryId != null;
  const hasNewSub = data.newSubcategory != null;

  if (hasSub === hasNewSub) {
    issue("subcategoryId", "Selecione ou crie uma subcategoria");
    return;
  }

  if (data.newCategory != null && !hasNewSub) {
    issue("subcategoryId", "Crie uma subcategoria para a nova categoria");
  }

  if (hasNewSub && (data.categoryId != null) === (data.newCategory != null)) {
    issue("categoryId", "Selecione ou crie a categoria da nova subcategoria");
  }
}

/** Nada escolhido nem criado. */
export const isClassificationEmpty = (data: CategoryClassificationValues): boolean =>
  data.categoryId == null && data.newCategory == null && data.subcategoryId == null && data.newSubcategory == null;

/**
 * Classificação de quem pode ficar sem categoria (`DEC-039`): `hasCategory` é a opção ligada na tela. Desligada,
 * nada é pedido, e o que tiver sido escolhido antes não vale.
 */
export const OptionalClassificationBaseSchema = CategoryClassificationBaseSchema.extend({
  hasCategory: z.boolean(),
});

export type OptionalClassificationValues = z.infer<
  typeof OptionalClassificationBaseSchema
>;

export function refineOptionalClassification(
  data: OptionalClassificationValues,
  ctx: z.RefinementCtx
) {
  if (data.hasCategory) refineClassification(data, ctx);
}

/**
 * O schema de gravação de quem pode ficar sem categoria. Com a opção desligada, a classificação é descartada antes
 * de conferir: uma categoria nova pode ter ficado pela metade no formulário.
 */
export const dropUnusedClassification = <T extends z.ZodType>(schema: T) =>
  z.preprocess((input) => {
    if (typeof input !== "object" || input === null || (input as { hasCategory?: unknown }).hasCategory !== false) return input;
    return { ...input, categoryId: null, newCategory: null, subcategoryId: null, newSubcategory: null };
  }, schema);

export const CategoryClassificationSchema =
  CategoryClassificationBaseSchema.superRefine(refineClassification);

/**
 * Rascunho sem exigir nome: usado nos passos que escolhem a classificação, que apontam o nome que falta ou não cabe
 * no campo onde ele foi digitado.
 */
export const LooseCategoryDraftSchema = CategoryDraftSchema.extend({
  name: z.string(),
});

export const looseCategoryDrafts = {
  newCategory: LooseCategoryDraftSchema.nullable().optional(),
  newSubcategory: LooseCategoryDraftSchema.nullable().optional(),
};

const NameSchema = CategoryDraftSchema.shape.name;

/** O nome já digitado na busca pode não ter tela própria: o que não couber é apontado onde foi escolhido. O vazio ainda será preenchido. */
function refineTypedNames({ newCategory, newSubcategory }: CategoryClassificationValues, ctx: z.RefinementCtx) {
  for (const [path, draft] of [["categoryId", newCategory], ["subcategoryId", newSubcategory]] as const) {
    const result = draft?.name ? NameSchema.safeParse(draft.name) : null;
    if (result?.error) ctx.addIssue({ code: "custom", path: [path], message: result.error.issues[0].message });
  }
}

/** Os dois campos numa tela só, no computador: o nome da subcategoria nova é digitado ali, e pode não haver outra tela para ele. */
export function refineNamedClassification(data: CategoryClassificationValues, ctx: z.RefinementCtx) {
  refineTypedNames(data, ctx);
  refineClassification(data, ctx);
  if (data.newSubcategory && !data.newSubcategory.name.trim()) {
    ctx.addIssue({ code: "custom", path: ["subcategoryId"], message: "Digite o nome da nova subcategoria" });
  }
}

/** O mesmo, para quem pode ficar sem categoria. */
export function refineOptionalNamedClassification(data: OptionalClassificationValues, ctx: z.RefinementCtx) {
  if (data.hasCategory) refineNamedClassification(data, ctx);
}

/** Passo de categoria (mobile): escolher uma existente ou criar. */
export const CategoryStepSchema = CategoryClassificationBaseSchema.extend(
  looseCategoryDrafts
).superRefine((data, ctx) => {
  refineTypedNames(data, ctx);
  if ((data.categoryId != null) === (data.newCategory != null)) {
    ctx.addIssue({
      code: "custom",
      path: ["categoryId"],
      message: "Selecione ou crie uma categoria",
    });
  }
});

/** Passo de subcategoria (mobile). */
export const SubcategoryStepSchema = CategoryClassificationBaseSchema.extend(
  looseCategoryDrafts
).superRefine((data, ctx) => {
  refineTypedNames(data, ctx);
  refineClassification(data, ctx);
});

/** Os dois campos no computador. */
export const NamedSubcategoryStepSchema = CategoryClassificationBaseSchema.extend(looseCategoryDrafts).superRefine(refineNamedClassification);

export const NewCategoryStepSchema = z.object({
  newCategory: CategoryDraftSchema,
});

export const NewSubcategoryStepSchema = z.object({
  newSubcategory: CategoryDraftSchema,
});
