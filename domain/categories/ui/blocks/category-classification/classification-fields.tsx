"use client";

import * as React from "react";
import { useWatch } from "react-hook-form";
import { useWizard } from "@/components/wizard";
import type { FormFieldItem, FormFieldRow } from "@/types/form.types";
import type {
    CategoryClassificationValues,
    CategoryDraft,
} from "@/domain/categories/models/category-classification.schema";
import type { CategoryOptions } from "@/domain/categories/models/category.schema";
import { CategoryAppearanceFields, type SearchTokens } from "./category-appearance-fields";
import {
    CategoryComboboxControl,
    CategoryPickerControl,
    SubcategoryComboboxControl,
    SubcategoryPickerControl,
} from "./classification-controls";

type Item = FormFieldItem<CategoryClassificationValues>;
type Row = FormFieldRow<CategoryClassificationValues>;

/** Desktop: linha "Categoria | Subcategoria" com comboboxes. */
export function createClassificationRow(options: CategoryOptions, isOptional = false): Row {
    return {
        className: "[&:has(>:nth-child(2))]:grid-cols-2",
        row: [
            {
                name: "categoryId",
                label: isOptional ? "Categoria (opcional)" : "Categoria",
                children: <CategoryComboboxControl options={options} />,
            },
            {
                name: "subcategoryId",
                label: "Subcategoria",
                children: <SubcategoryComboboxControl options={options} />,
            },
        ],
    };
}

/** Mobile: seletor de categoria (filtro / pai da nova subcategoria). */
export function createCategoryPickerField(options: CategoryOptions): Item {
    return {
        name: "categoryId",
        children: <CategoryPickerControl options={options} />,
    };
}

/** Mobile: seletor de subcategoria filtrado pela categoria. */
export function createSubcategoryPickerField(options: CategoryOptions): Item {
    return {
        name: "subcategoryId",
        children: <SubcategoryPickerControl options={options} />,
    };
}

function draftNameError(error: unknown): string | undefined {
    const e = error as { name?: { message?: string }; message?: string } | undefined;
    return e?.name?.message ?? e?.message;
}

function NewSubcategoryParent({
    options,
    children,
}: {
    options: CategoryOptions;
    children: (parentName: string | null) => React.ReactNode;
}) {
    const [categoryId, newCategory] = useWatch<
        CategoryClassificationValues,
        ["categoryId", "newCategory"]
    >({ name: ["categoryId", "newCategory"] });
    const parentName =
        newCategory?.name ||
        options.categories.find((c) => c.id === categoryId)?.name ||
        null;
    return <>{children(parentName)}</>;
}

/**
 * Categoria nova: a subcategoria nova nasceu com a cor dela, então acompanha
 * as trocas de cor enquanto o usuário não tiver escolhido outra.
 */
function NewCategoryFields({
    searchTokens,
    value,
    onChange,
    nameError,
}: {
    searchTokens: SearchTokens;
    value: CategoryDraft | null;
    onChange: (value: CategoryDraft) => void;
    nameError?: string;
}) {
    const { data, update } = useWizard<CategoryClassificationValues>();
    return (
        <CategoryAppearanceFields
            entity="category"
            searchTokens={searchTokens}
            value={value}
            nameError={nameError}
            onChange={(next) => {
                const sub = data.newSubcategory;
                if (sub && next.color !== value?.color && sub.color === value?.color) {
                    update({ newSubcategory: { ...sub, color: next.color } });
                }
                onChange(next);
            }}
        />
    );
}

/** Passo de criação de categoria: nome, cor e ícone. */
export function createNewCategoryField(searchTokens: SearchTokens): Item {
    return {
        name: "newCategory",
        render: ({ field, fieldState }) => (
            <NewCategoryFields
                searchTokens={searchTokens}
                value={field.value as CategoryDraft | null}
                onChange={field.onChange}
                nameError={draftNameError(fieldState.error)}
            />
        ),
    };
}

/** Passo de criação de subcategoria: nome, cor e ícone (pai exibido na prévia). */
export function createNewSubcategoryField(
    options: CategoryOptions,
    searchTokens: SearchTokens
): Item {
    return {
        name: "newSubcategory",
        render: ({ field, fieldState }) => (
            <NewSubcategoryParent options={options}>
                {(parentName) => (
                    <CategoryAppearanceFields
                        entity="subcategory"
                        searchTokens={searchTokens}
                        parentName={parentName}
                        value={field.value as CategoryDraft | null}
                        onChange={field.onChange}
                        nameError={draftNameError(fieldState.error)}
                    />
                )}
            </NewSubcategoryParent>
        ),
    };
}
