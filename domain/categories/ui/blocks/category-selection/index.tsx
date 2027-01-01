"use client";

import * as React from "react";
import { Tag } from "lucide-react";
import { useWatch, type FieldValues, type Path } from "react-hook-form";
import { EntityAvatar } from "@/components/entity-avatar";
import { OptionCombobox } from "@/components/option-combobox";
import { ClearButton, OptionComboboxRow } from "@/components/option-rows";
import { Button } from "@/components/ui/button";
import { ComboboxTrigger } from "@/components/ui/combobox";
import { groupSubcategories } from "@/domain/categories/core/category-option-groups";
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
import { cn } from "@/lib/utils";
import type { FormFieldItem } from "@/types/form.types";
import { NewCategoryPanel } from "./new-category-panel";

interface SelectionProps {
    options: CategoryOptions;
    /** Tradução dos termos da busca de ícones (injetada: o domínio não importa feature). */
    searchTokens: SearchTokens;
}

/**
 * Escolher a categoria é um combobox com as subcategorias agrupadas; criar uma é um painel por cima do formulário. Uma
 * que já está sendo criada volta direto ao painel.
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

    const groups = React.useMemo(() => groupSubcategories(options), [options]);
    // A cor de uma categoria antiga pode estar gravada pelo nome; no painel, ela é comparada com as da paleta.
    const categories = React.useMemo(() => options.categories.map((category) => ({ ...category, color: resolveCategoryHexColor(category.color) })), [options.categories]);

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
        combobox: {
            groups,
            isOpen: isListOpen,
            onOpenChange: (open: boolean) => {
                const current = open ? classificationToDrafts({ categoryId, newCategory, newSubcategory }, categories) : null;
                if (current) openPanel(current);
                else setIsListOpen(open);
            },
            onSelect: (id: string | number) => {
                const subcategory = options.subcategories.find((item) => item.id === id);
                if (subcategory) save(selectSubcategoryPatch(subcategory));
            },
            searchPlaceholder: "Buscar ou criar categoria...",
            emptyMessage: "Nenhuma categoria. Digite para criar.",
            create: [
                { noun: "categoria", onCreate: (name: string) => openPanel(startCategoryDrafts(name)) },
                { noun: "subcategoria", onCreate: (name: string) => openPanel(startSubcategoryDrafts(name)) },
            ],
        },
        selectedId: subcategoryId ?? null,
        panel: drafts && (
            <NewCategoryPanel
                isOpen={isPanelOpen}
                onClose={closePanel}
                onOpenChangeComplete={(open) => {
                    if (!open) setDrafts(null);
                }}
                categories={categories}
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

/** A linha da categoria no bloco "Opcional" (`hasCategory`). */
export function CategoryOptionRow({ fallback, ...props }: SelectionProps & { fallback: string }) {
    const hasCategory = useWatch<OptionalClassificationValues, "hasCategory">({ name: "hasCategory" });
    const { apply } = useClassificationPatch();
    const { selected, selectedId, combobox, triggerRef, panel } = useCategorySelection(props, (patch) => apply({ ...patch, hasCategory: true }));

    return (
        <>
            <OptionComboboxRow
                {...combobox}
                icon={Tag}
                label="Categoria"
                value={hasCategory ? (selected?.name ?? null) : null}
                selectedId={selectedId}
                fallback={fallback}
                onClear={() => apply({ ...clearClassificationPatch(), hasCategory: false })}
                triggerRef={triggerRef}
            />
            {panel}
        </>
    );
}

function CategorySelect({ options, searchTokens, ...a11y }: SelectionProps & { id?: string; "aria-invalid"?: boolean }) {
    const { apply } = useClassificationPatch();
    const { selected, selectedId, combobox, triggerRef, panel } = useCategorySelection({ options, searchTokens }, apply);

    return (
        <div className="relative">
            <OptionCombobox {...combobox} value={selectedId} anchor={triggerRef}>
                <ComboboxTrigger
                    {...a11y}
                    ref={triggerRef}
                    render={<Button type="button" variant="outline" />}
                    className={cn("w-full justify-start font-normal", selected ? "[&>svg:last-child]:invisible" : "text-muted-foreground")}
                >
                    {selected && <EntityAvatar name={selected.name} icon={selected.icon ?? null} color={selected.color ?? null} size="sm" className="-ml-1 size-6 min-w-6 rounded-md" />}
                    <span className="min-w-0 flex-1 truncate text-left">{selected?.name ?? "Buscar ou criar categoria"}</span>
                </ComboboxTrigger>
            </OptionCombobox>
            {selected && <ClearButton label="Limpar categoria" onClear={() => apply(clearClassificationPatch())} fieldRef={triggerRef} />}
            {panel}
        </div>
    );
}

/** A categoria como campo obrigatório de um formulário do computador. */
export const categorySelectField = <T extends FieldValues>(props: SelectionProps): FormFieldItem<T> => ({
    name: "subcategoryId" as Path<T>,
    label: "Categoria",
    children: () => <CategorySelect {...props} />,
});
