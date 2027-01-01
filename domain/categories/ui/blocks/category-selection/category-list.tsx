"use client";

import * as React from "react";
import { ChevronLeft } from "lucide-react";
import type { CategoryOptions, SubcategoryOption } from "@/domain/categories/models/category.schema";
import { CategoryEntityPicker } from "@/domain/categories/ui/components/category-entity-picker";
import { SubcategoryEntityPicker } from "@/domain/categories/ui/components/subcategory-entity-picker";
import type { EntityOption } from "@/types/entity.types";

interface Props {
    options: CategoryOptions;
    categoryId: number | null;
    subcategoryId: number | null;
    onSelect: (subcategory: SubcategoryOption) => void;
    /** Sem `parent`, o nome é o de uma categoria; com ele, o de uma subcategoria dela. */
    onCreate: (name: string, parent: EntityOption | null) => void;
    /** Escolher de novo o que já estava escolhido. */
    onKeep: () => void;
}

/** A das subcategorias desconta o botão de voltar, para o painel não mudar de tamanho ao passar de uma para a outra. */
const CATEGORY_LIST_CLASS = "h-52 max-h-52";
const SUBCATEGORY_LIST_CLASS = "h-43 max-h-43";

/** Categoria e, depois, subcategoria, no mesmo lugar. */
export function CategoryList({ options, categoryId, subcategoryId, onSelect, onCreate, onKeep }: Props) {
    const [parentId, setParentId] = React.useState(categoryId);
    const searchRef = React.useRef<HTMLDivElement>(null);
    const hasMoved = React.useRef(false);
    // O item tocado some com a lista dele: o teclado segue na busca da outra. Ao abrir, quem foca é o painel.
    React.useEffect(() => {
        if (hasMoved.current) searchRef.current?.querySelector("input")?.focus();
    }, [parentId]);
    const goTo = (id: number | null) => {
        hasMoved.current = true;
        setParentId(id);
    };
    const parent = options.categories.find(({ id }) => id === parentId) ?? null;

    if (!parent) {
        return (
            <div ref={searchRef}>
                <CategoryEntityPicker
                    categories={options.categories}
                    subcategories={options.subcategories}
                    value={null}
                    indicator="chevron"
                    onChange={goTo}
                    onCreate={(name) => onCreate(name, null)}
                    searchPlaceholder="Buscar ou criar categoria..."
                    listClassName={CATEGORY_LIST_CLASS}
                />
            </div>
        );
    }

    return (
        <div ref={searchRef} className="flex flex-col gap-2">
            <button
                type="button"
                onClick={() => goTo(null)}
                aria-label="Voltar para as categorias"
                className="-mx-1 flex h-7 items-center gap-1 self-start rounded-md px-1.5 text-sm font-medium outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
            >
                <ChevronLeft className="size-4 text-muted-foreground" />
                {parent.name}
            </button>
            <SubcategoryEntityPicker
                key={parent.id}
                subcategories={options.subcategories}
                parentCategory={parent}
                value={subcategoryId}
                allowDeselect
                onChange={(id) => {
                    const subcategory = options.subcategories.find((sub) => sub.id === id);
                    if (subcategory) onSelect(subcategory);
                    else onKeep();
                }}
                onCreate={(name) => onCreate(name, parent)}
                searchPlaceholder="Buscar ou criar subcategoria..."
                emptyMessage="Nenhuma subcategoria. Digite para criar."
                listClassName={SUBCATEGORY_LIST_CLASS}
            />
        </div>
    );
}
