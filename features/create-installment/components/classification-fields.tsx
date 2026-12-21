import { translateIconSearchAction } from "@/features/icon-search/actions/translate-icon-search.action";
import type { FormFieldItem, FormFieldRow } from "@/types/form.types";
import type { InstallmentFormValues } from "@/features/create-installment/schemas/create-installment.schema";
import type { CategoryOptions } from "@/domain/categories/models/category.schema";
import {
    createCategoryPickerField,
    createClassificationRow,
    createNewCategoryField,
    createNewSubcategoryField,
    createSubcategoryPickerField,
} from "@/domain/categories/ui/blocks/category-classification/classification-fields";
import { ROW_CLASS } from "@/features/create-installment/components/form-fields";

/**
 * A classificação é a mesma de recorrências (mesmos quatro campos no form),
 * então os campos e controles são reaproveitados. Só o tipo do form muda.
 */
type Item = FormFieldItem<InstallmentFormValues>;
type Row = FormFieldRow<InstallmentFormValues>;

/** Mesma grade (2 colunas iguais, mesmo gap) das demais linhas. */
export const installmentClassificationRow = (o: CategoryOptions): Row => ({
    ...(createClassificationRow(o) as unknown as Row),
    className: ROW_CLASS,
});
export const installmentCategoryPickerField = (o: CategoryOptions) =>
    createCategoryPickerField(o) as unknown as Item;
export const installmentSubcategoryPickerField = (o: CategoryOptions) =>
    createSubcategoryPickerField(o) as unknown as Item;
export const installmentNewCategoryField = () =>
    createNewCategoryField(translateIconSearchAction) as unknown as Item;
export const installmentNewSubcategoryField = (o: CategoryOptions) =>
    createNewSubcategoryField(o, translateIconSearchAction) as unknown as Item;
