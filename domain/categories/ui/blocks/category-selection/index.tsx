"use client";

import * as React from "react";
import { ChevronDown, Tag } from "lucide-react";
import { useFormContext, useWatch, type FieldValues, type Path } from "react-hook-form";
import { EntityIcon, getEntityColorTheme } from "@/components/entity-avatar";
import { ClearButton, OptionPopover, OptionRow } from "@/components/option-rows";
import { Button } from "@/components/ui/button";
import { Popover, PopoverTrigger } from "@/components/ui/popover";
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
import { CategoryList } from "./category-list";
import { NewCategoryPanel } from "./new-category-panel";

interface SelectionProps {
    options: CategoryOptions;
    /** Tradução dos termos da busca de ícones (injetada: o domínio não importa feature). */
    searchTokens: SearchTokens;
}

/**
 * Escolher a categoria é uma lista que abre no campo; criar uma é um painel por cima do formulário. Uma que já está
 * sendo criada volta direto ao painel.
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
    // O foco volta ao campo antes de o painel sair: saindo com ele, o formulário de trás ficaria fora da ordem do Tab.
    const closePanel = () => {
        triggerRef.current?.focus({ preventScroll: true });
        setIsPanelOpen(false);
    };

    const openPanel = (next: NewCategoryDrafts) => {
        setDrafts(next);
        setIsListOpen(false);
        setIsPanelOpen(true);
    };

    return {
        triggerRef,
        selected: newSubcategory ?? options.subcategories.find(({ id }) => id === subcategoryId) ?? null,
        isListOpen,
        onListOpenChange: (open: boolean) => {
            const current = open ? classificationToDrafts({ categoryId, newCategory, newSubcategory }, options.categories) : null;
            if (current) openPanel(current);
            else setIsListOpen(open);
        },
        list: (
            <CategoryList
                options={options}
                categoryId={categoryId ?? null}
                subcategoryId={subcategoryId ?? null}
                onSelect={(subcategory) => {
                    save(selectSubcategoryPatch(subcategory));
                    setIsListOpen(false);
                }}
                onCreate={(name, parent) => openPanel(parent ? startSubcategoryDrafts(name, { ...parent, color: resolveCategoryHexColor(parent.color) }) : startCategoryDrafts(name))}
                onKeep={() => setIsListOpen(false)}
            />
        ),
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

/** A linha da categoria no bloco "Opcional" (`hasCategory`). */
export function CategoryOptionRow({ fallback, ...props }: SelectionProps & { fallback: string }) {
    const hasCategory = useWatch<OptionalClassificationValues, "hasCategory">({ name: "hasCategory" });
    const { apply } = useClassificationPatch();
    const { triggerRef, selected, isListOpen, onListOpenChange, list, panel } = useCategorySelection(props, (patch) => apply({ ...patch, hasCategory: true }));

    return (
        <>
            <OptionRow
                icon={Tag}
                label="Categoria"
                value={hasCategory ? (selected?.name ?? null) : null}
                fallback={fallback}
                onClear={() => apply({ ...clearClassificationPatch(), hasCategory: false })}
                isOpen={isListOpen}
                onOpenChange={onListOpenChange}
                triggerRef={triggerRef}
            >
                {list}
            </OptionRow>
            {panel}
        </>
    );
}

function CategorySelect({ options, searchTokens, ...a11y }: SelectionProps & { id?: string; "aria-invalid"?: boolean }) {
    const { apply } = useClassificationPatch();
    const { clearErrors } = useFormContext<OptionalClassificationValues>();
    const { triggerRef, selected, isListOpen, onListOpenChange, list, panel } = useCategorySelection({ options, searchTokens }, (patch) => {
        apply(patch);
        clearErrors(["categoryId", "subcategoryId"]);
    });
    const theme = getEntityColorTheme(selected?.color);

    return (
        <div className="relative">
            <Popover open={isListOpen} onOpenChange={onListOpenChange}>
                <PopoverTrigger
                    ref={triggerRef}
                    render={<Button {...a11y} type="button" variant="outline" className={cn("h-9 w-full justify-start gap-2.5 px-3 pr-10 font-normal", !selected && "text-muted-foreground")} />}
                >
                    {selected && (
                        <span style={theme.style} className={cn("flex size-6 shrink-0 items-center justify-center rounded-md", theme.palette?.bg, theme.palette?.text)}>
                            <EntityIcon name={selected.icon} className="size-3.5" />
                        </span>
                    )}
                    <span className="truncate">{selected?.name ?? "Escolher ou criar categoria"}</span>
                </PopoverTrigger>
                <OptionPopover label="Categoria">{list}</OptionPopover>
            </Popover>
            {selected ? (
                <ClearButton label="Limpar categoria" onClick={() => {
                        apply(clearClassificationPatch());
                        triggerRef.current?.focus();
                    }} />
            ) : (
                <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
            )}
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
