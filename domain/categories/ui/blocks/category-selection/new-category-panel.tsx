"use client";

import * as React from "react";
import { VerticalLayout } from "@/components/form";
import { SideDrawer } from "@/components/side-drawer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { chooseParent, patchCategoryDraft, type NewCategoryDrafts } from "@/domain/categories/core/new-category-drafts";
import { CategoryDraftSchema, type CategoryDraft } from "@/domain/categories/models/category-classification.schema";
import type { SearchTokens } from "@/domain/categories/ui/blocks/category-classification/category-appearance-fields";
import { EntityCombobox } from "@/domain/categories/ui/blocks/category-classification/entity-combobox";
import { CategoryColorPicker } from "@/domain/categories/ui/blocks/color-picker";
import { CategoryIconPicker } from "@/domain/categories/ui/blocks/icon-picker";
import type { EntityOption } from "@/types/entity.types";

type Target = "category" | "subcategory";

interface FormProps {
    categories: readonly EntityOption[];
    initialDrafts: NewCategoryDrafts;
    searchTokens: SearchTokens;
    onConfirm: (drafts: NewCategoryDrafts) => void;
    onClose: () => void;
}

interface Props extends FormProps {
    isOpen: boolean;
    onOpenChangeComplete: (open: boolean) => void;
}

/** Cria a subcategoria, e a categoria se ela também for nova, num painel por cima do formulário, com a cor e o ícone à vista. */
export function NewCategoryPanel({ isOpen, onOpenChangeComplete, ...form }: Props) {
    return (
        <SideDrawer
            isOpen={isOpen}
            onClose={form.onClose}
            onOpenChangeComplete={onOpenChangeComplete}
            belongsToForm
            title={form.initialDrafts.category ? "Nova categoria" : "Nova subcategoria"}
            description="É criada junto com o que você está cadastrando."
        >
            <NewCategoryForm {...form} />
        </SideDrawer>
    );
}

/** O formato de erro dos campos do projeto. */
const errorOf = (message: string | undefined) => (message ? { type: "custom", message } : undefined);

const nameError = (draft: CategoryDraft, missing: string) =>
    errorOf(draft.name.trim() ? CategoryDraftSchema.safeParse(draft).error?.issues[0].message : missing);

function NewCategoryForm({ categories, initialDrafts, searchTokens, onConfirm, onClose }: FormProps) {
    const id = React.useId();
    const [drafts, setDrafts] = React.useState(initialDrafts);
    const [chosenTarget, setChosenTarget] = React.useState<Target>("category");
    const [isChecked, setIsChecked] = React.useState(false);

    const { parent, category, subcategory } = drafts;
    const target = category ? chosenTarget : "subcategory";
    const styled = (target === "category" && category) || subcategory;

    const patchSubcategory = (change: Partial<CategoryDraft>) => setDrafts((current) => ({ ...current, subcategory: { ...current.subcategory, ...change } }));
    const patchCategory = (change: Partial<CategoryDraft>) => setDrafts((current) => patchCategoryDraft(current, change));
    const patchStyled = target === "category" ? patchCategory : patchSubcategory;

    const categoryError = category ? nameError(category, "Digite o nome da categoria") : errorOf(parent ? undefined : "Selecione ou crie uma categoria");
    const subcategoryError = nameError(subcategory, "Digite o nome da subcategoria");

    const submit = (event: React.FormEvent) => {
        event.preventDefault();
        // O painel é filho do formulário de trás na árvore do React, e o envio subiria até ele.
        event.stopPropagation();
        if (categoryError || subcategoryError) return setIsChecked(true);
        onConfirm(drafts);
    };

    return (
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
            <VerticalLayout id={`${id}-category`} label="Categoria" error={isChecked ? categoryError : undefined}>
                <EntityCombobox
                    id={`${id}-category`}
                    aria-invalid={isChecked && Boolean(categoryError)}
                    options={categories}
                    value={parent?.id}
                    draft={category}
                    placeholder="Buscar ou criar categoria"
                    emptyMessage="Nenhuma categoria encontrada"
                    onSelect={(option) => setDrafts((current) => chooseParent(current, categories.find((item) => item.id === option.id) ?? null))}
                    onCreate={(name) => patchCategory({ name })}
                    onClear={() => setDrafts((current) => chooseParent(current, null))}
                />
            </VerticalLayout>
            <VerticalLayout id={`${id}-subcategory`} label="Nome da subcategoria" error={isChecked ? subcategoryError : undefined}>
                <Input
                    id={`${id}-subcategory`}
                    data-initial-focus={initialDrafts.category ? true : undefined}
                    aria-invalid={isChecked && Boolean(subcategoryError)}
                    value={subcategory.name}
                    onChange={(event) => patchSubcategory({ name: event.target.value })}
                    placeholder="Ex: Aluguel, Internet..."
                    data-1p-ignore="true"
                    className="h-9"
                />
            </VerticalLayout>

            {category && (
                <Tabs value={target} onValueChange={(next) => setChosenTarget(next as Target)}>
                    <TabsList aria-label="De quem são a cor e o ícone" className="w-full">
                        <TabsTrigger value="category">Categoria</TabsTrigger>
                        <TabsTrigger value="subcategory">Subcategoria</TabsTrigger>
                    </TabsList>
                </Tabs>
            )}
            <CategoryColorPicker value={styled.color} onChange={(color) => patchStyled({ color })} allowDeselect={false} />
            <CategoryIconPicker searchTokens={searchTokens} value={styled.icon} onChange={(icon) => patchStyled({ icon })} activeColor={styled.color} allowDeselect={false} />

            <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={onClose}>
                    Voltar
                </Button>
                <Button type="submit">Usar {category ? "categoria" : "subcategoria"}</Button>
            </div>
        </form>
    );
}
