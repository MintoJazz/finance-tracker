"use client";

import * as React from "react";
import { Pencil } from "lucide-react";
import { EntityIcon } from "@/components/entity-avatar";
import { SideDrawer } from "@/components/side-drawer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { patchCategoryDraft, type NewCategoryDrafts } from "@/domain/categories/core/new-category-drafts";
import { CategoryDraftSchema, type CategoryDraft } from "@/domain/categories/models/category-classification.schema";
import { DEFAULT_CATEGORY_COLOR, DEFAULT_CATEGORY_ICON } from "@/domain/categories/models/category.schema";
import type { SearchTokens } from "@/domain/categories/ui/blocks/category-classification/category-appearance-fields";
import { CategoryColorPicker } from "@/domain/categories/ui/blocks/color-picker";
import { CategoryIconPicker } from "@/domain/categories/ui/blocks/icon-picker";
import { cn } from "@/lib/utils";

type Target = "category" | "subcategory";

const LABELS = {
    category: { name: "Nome da categoria", example: "Ex: Moradia, Assinaturas...", of: "da categoria" },
    subcategory: { name: "Nome da subcategoria", example: "Ex: Aluguel, Internet...", of: "da subcategoria" },
} as const;

function nameError(target: Target, draft: CategoryDraft): string | null {
    if (!draft.name.trim()) return `Digite o ${LABELS[target].name.toLowerCase()}`;
    return CategoryDraftSchema.safeParse(draft).error?.issues[0].message ?? null;
}

interface Props {
    isOpen: boolean;
    onClose: () => void;
    onOpenChangeComplete: (open: boolean) => void;
    initialDrafts: NewCategoryDrafts;
    searchTokens: SearchTokens;
    onConfirm: (drafts: NewCategoryDrafts) => void;
}

/** Cria a categoria e a subcategoria num painel por cima do formulário, com a cor e o ícone sempre à vista. */
export function NewCategoryPanel({ isOpen, onClose, onOpenChangeComplete, initialDrafts, ...form }: Props) {
    const { parent } = initialDrafts;
    return (
        <SideDrawer
            isOpen={isOpen}
            onClose={onClose}
            onOpenChangeComplete={onOpenChangeComplete}
            belongsToForm
            title={parent ? "Nova subcategoria" : "Nova categoria"}
            description={parent ? `Em ${parent.name}. É criada junto com o que você está cadastrando.` : "É criada junto com o que você está cadastrando."}
        >
            <NewCategoryForm {...form} initialDrafts={initialDrafts} onClose={onClose} />
        </SideDrawer>
    );
}

function NewCategoryForm({ initialDrafts, searchTokens, onConfirm, onClose }: Pick<Props, "initialDrafts" | "searchTokens" | "onConfirm" | "onClose">) {
    const [drafts, setDrafts] = React.useState(initialDrafts);
    const [target, setTarget] = React.useState<Target>(initialDrafts.category ? "category" : "subcategory");
    const [isChecked, setIsChecked] = React.useState(false);

    const styled = drafts[target] ?? drafts.subcategory;
    const patch = (key: Target, change: Partial<CategoryDraft>) =>
        setDrafts((current) => (key === "category" ? patchCategoryDraft(current, change) : { ...current, subcategory: { ...current.subcategory, ...change } }));

    const errors = { category: drafts.category && nameError("category", drafts.category), subcategory: nameError("subcategory", drafts.subcategory) };

    const submit = (event: React.FormEvent) => {
        event.preventDefault();
        // O painel é filho do formulário de trás na árvore do React, e o envio subiria até ele.
        event.stopPropagation();
        if (errors.category || errors.subcategory) return setIsChecked(true);
        onConfirm(drafts);
    };

    const nameField = (key: Target, draft: CategoryDraft) => (
        <NameField
            target={key}
            draft={draft}
            error={isChecked ? errors[key] : null}
            isStyling={target === key}
            onStyle={() => setTarget(key)}
            onChange={(name) => patch(key, { name })}
        />
    );

    return (
        <form noValidate onSubmit={submit} className="flex flex-col gap-4">
            {drafts.category && nameField("category", drafts.category)}
            {nameField("subcategory", drafts.subcategory)}

            <section aria-label={`Cor e ícone ${LABELS[target].of}`} className="flex flex-col gap-3 border-t pt-4">
                <h3 className="truncate text-sm font-medium">Cor e ícone de {styled.name.trim() || LABELS[target].name.toLowerCase().replace("nome da ", "")}</h3>
                <CategoryColorPicker value={styled.color} onChange={(color) => patch(target, { color })} allowDeselect={false} />
                <CategoryIconPicker
                    searchTokens={searchTokens}
                    value={styled.icon}
                    onChange={(icon) => patch(target, { icon })}
                    activeColor={styled.color}
                    allowDeselect={false}
                    showLabel={false}
                />
            </section>

            <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={onClose}>
                    Voltar
                </Button>
                <Button type="submit">Usar {drafts.category ? "categoria" : "subcategoria"}</Button>
            </div>
        </form>
    );
}

interface NameFieldProps {
    target: Target;
    draft: CategoryDraft;
    error: string | null;
    isStyling: boolean;
    onStyle: () => void;
    onChange: (name: string) => void;
}

/** O nome e, ao lado, como vai ficar; tocar no ícone traz a cor e o ícone dele para a parte de baixo. */
function NameField({ target, draft, error, isStyling, onStyle, onChange }: NameFieldProps) {
    const id = React.useId();
    const color = draft.color || DEFAULT_CATEGORY_COLOR;
    return (
        <div className="flex flex-col gap-1.5">
            <Label htmlFor={id}>{LABELS[target].name}</Label>
            <div className="flex items-center gap-3">
                <button
                    type="button"
                    onClick={onStyle}
                    aria-pressed={isStyling}
                    aria-label={`Trocar cor e ícone ${LABELS[target].of}`}
                    title="Trocar cor e ícone"
                    style={{ backgroundColor: `${color}1F`, color }}
                    className={cn(
                        "relative flex size-9 shrink-0 items-center justify-center rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring",
                        isStyling && "ring-2 ring-foreground/70 ring-offset-2 ring-offset-card",
                    )}
                >
                    <EntityIcon name={draft.icon || DEFAULT_CATEGORY_ICON} className="size-4.5" />
                    <span aria-hidden className="absolute -right-1.5 -bottom-1.5 flex size-4 items-center justify-center rounded-full border bg-card text-muted-foreground">
                        <Pencil className="size-2.5" />
                    </span>
                </button>
                <Input
                    id={id}
                    value={draft.name}
                    onChange={(event) => onChange(event.target.value)}
                    aria-invalid={Boolean(error)}
                    placeholder={LABELS[target].example}
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                    data-initial-focus={target === "subcategory" || undefined}
                    data-1p-ignore="true"
                    data-lpignore="true"
                />
            </div>
            {error && <p className="text-xs text-destructive">{error}</p>}
        </div>
    );
}
