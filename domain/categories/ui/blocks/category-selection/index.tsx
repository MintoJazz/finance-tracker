"use client";

import * as React from "react";
import { Tag } from "lucide-react";
import { useWatch, type FieldValues, type Path } from "react-hook-form";
import { EntityAvatar } from "@/components/entity-avatar";
import { OptionPickerField, OptionPickerRow } from "@/components/option-rows";
import { toCategoryOptions, toSubcategoryOptions } from "@/domain/categories/core/category-picker-options";
import { clearClassificationPatch, selectSubcategoryPatch, type ClassificationPatch } from "@/domain/categories/core/classification-patch";
import {
    classificationToDrafts,
    draftsToClassification,
    startCategoryDrafts,
    startSubcategoryDrafts,
    type NewCategoryDrafts,
} from "@/domain/categories/core/new-category-drafts";
import type { OptionalClassificationValues } from "@/domain/categories/models/category-classification.schema";
import type { CategoryOptions } from "@/domain/categories/models/category.schema";
import type { SearchTokens } from "@/domain/categories/ui/blocks/category-classification/category-appearance-fields";
import { useClassificationPatch } from "@/domain/categories/ui/blocks/category-classification/use-classification-patch";
import { resolveCategoryHexColor } from "@/domain/categories/ui/blocks/color-picker";
import type { FormFieldItem } from "@/types/form.types";
import { NewCategoryPanel } from "./new-category-panel";

interface SelectionProps {
    options: CategoryOptions;
    /** Tradução dos termos da busca de ícones (injetada: o domínio não importa feature). */
    searchTokens: SearchTokens;
}

/**
 * Escolher a categoria é um lista em duas etapas, categoria e depois subcategoria; criar uma é um painel por cima do formulário.
 * Uma que já está sendo criada volta direto ao painel.
 */
function useCategorySelection({ options, searchTokens }: SelectionProps, save: (patch: ClassificationPatch) => void) {
    const [categoryId, newCategory, subcategoryId, newSubcategory] = useWatch<OptionalClassificationValues, ["categoryId", "newCategory", "subcategoryId", "newSubcategory"]>({
        name: ["categoryId", "newCategory", "subcategoryId", "newSubcategory"],
    });
    const [isListOpen, setIsListOpen] = React.useState(false);
    const [isPanelOpen, setIsPanelOpen] = React.useState(false);
    /** Fica até o painel terminar de sair, para ele não sumir no meio do movimento. */
    const [drafts, setDrafts] = React.useState<NewCategoryDrafts | null>(null);
    const triggerRef = React.useRef<HTMLButtonElement>(null);

    /** A categoria aberta na lista; sem uma, a lista é a das categorias. */
    const [parentId, setParentId] = React.useState<number | null>(null);

    // A cor de uma categoria antiga pode estar gravada pelo nome; no painel, ela é comparada com as da paleta.
    const categories = React.useMemo(() => options.categories.map((category) => ({ ...category, color: resolveCategoryHexColor(category.color) })), [options.categories]);

    const parent = categories.find(({ id }) => id === parentId) ?? null;

    const openPanel = (next: NewCategoryDrafts) => {
        setDrafts(next);
        setIsListOpen(false);
        setIsPanelOpen(true);
    };
    // O foco volta ao campo antes de o painel sair: saindo com ele, o formulário de trás ficaria fora da ordem do Tab.
    const closePanel = () => {
        triggerRef.current?.focus({ preventScroll: true });
        setIsPanelOpen(false);
    };

    return {
        triggerRef,
        selected: newSubcategory ?? options.subcategories.find(({ id }) => id === subcategoryId) ?? null,
        picker: {
            options: parent ? toSubcategoryOptions(options, parent) : toCategoryOptions(options),
            selectedId: parent ? (subcategoryId ?? null) : (categoryId ?? null),
            parent: parent && { title: parent.name, backLabel: "Voltar para as categorias", onBack: () => setParentId(null) },
            isOpen: isListOpen,
            onOpenChange: (open: boolean) => {
                const current = open ? classificationToDrafts({ categoryId, newCategory, newSubcategory }, categories) : null;
                if (current) return openPanel(current);
                if (open) setParentId(categoryId ?? null);
                setIsListOpen(open);
            },
            onSelect: (id: string | number) => {
                if (!parent) return setParentId(Number(id));
                const subcategory = options.subcategories.find((item) => item.id === id);
                if (subcategory) save(selectSubcategoryPatch(subcategory));
            },
            create: {
                detail: parent ? "Nova subcategoria" : "Nova categoria",
                onCreate: (name: string) => openPanel(parent ? startSubcategoryDrafts(name, parent) : startCategoryDrafts(name)),
            },
            searchPlaceholder: parent ? "Buscar ou criar subcategoria..." : "Buscar ou criar categoria...",
            emptyMessage: parent ? "Nenhuma subcategoria. Digite para criar." : "Nenhuma categoria. Digite para criar.",
        },
        panel: drafts && (
            <NewCategoryPanel
                isOpen={isPanelOpen}
                onClose={closePanel}
                onOpenChangeComplete={(open) => {
                    if (!open) setDrafts(null);
                }}
                initialDrafts={drafts}
                searchTokens={searchTokens}
                onConfirm={(next) => {
                    save(draftsToClassification(next));
                    closePanel();
                }}
            />
        ),
    };
}

interface CategoryRowProps extends SelectionProps {
    fallback: string;
    /** O que foi escolhido vale; sem isto, a linha mostra o padrão. */
    isSet: boolean;
    onChange: (patch: ClassificationPatch, isSet: boolean) => void;
}

/** A linha da categoria num bloco "Opcional". */
export function CategoryRow({ fallback, isSet, onChange, ...props }: CategoryRowProps) {
    const { selected, picker, triggerRef, panel } = useCategorySelection(props, (patch) => onChange(patch, true));

    return (
        <>
            <OptionPickerRow
                {...picker}
                icon={Tag}
                label="Categoria"
                value={isSet ? (selected?.name ?? null) : null}
                fallback={fallback}
                onClear={() => onChange(clearClassificationPatch(), false)}
                triggerRef={triggerRef}
            />
            {panel}
        </>
    );
}

/** A mesma linha para quem guarda no formulário se tem categoria (`hasCategory`). */
export function CategoryOptionRow(props: SelectionProps & { fallback: string }) {
    const hasCategory = useWatch<OptionalClassificationValues, "hasCategory">({ name: "hasCategory" });
    const { apply } = useClassificationPatch();
    return <CategoryRow {...props} isSet={hasCategory} onChange={(patch, isSet) => apply({ ...patch, hasCategory: isSet })} />;
}

interface CategorySelectProps extends SelectionProps {
    /** O que o campo diz vazio, quando isso depende do resto do formulário. */
    placeholder?: React.ReactNode;
}

export function CategorySelect({ options, searchTokens, placeholder = "Escolher categoria", ...a11y }: CategorySelectProps & { id?: string; "aria-invalid"?: boolean }) {
    const { apply } = useClassificationPatch();
    const { selected, picker, triggerRef, panel } = useCategorySelection({ options, searchTokens }, apply);

    return (
        <>
            <OptionPickerField
                {...picker}
                {...a11y}
                leading={selected && <EntityAvatar name={selected.name} icon={selected.icon ?? null} color={selected.color ?? null} size="sm" className="-ml-1 size-6 min-w-6 rounded-md" />}
                value={selected?.name ?? null}
                placeholder={placeholder}
                clearLabel="Limpar categoria"
                onClear={() => apply(clearClassificationPatch())}
                triggerRef={triggerRef}
            />
            {panel}
        </>
    );
}

/** A categoria como campo comum de um formulário do computador. */
export const categorySelectField = <T extends FieldValues>(props: CategorySelectProps): FormFieldItem<T> => ({
    name: "subcategoryId" as Path<T>,
    label: "Categoria",
    children: () => <CategorySelect {...props} />,
});
