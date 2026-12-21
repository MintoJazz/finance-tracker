"use client";

import { useMemo } from "react";
import { EntityPicker } from "@/components/entity-picker";
import type { EntityPickerItem, EntityPickerSingleProps } from "@/components/entity-picker/types";
import type { EntityOption } from "@/types/entity.types";

export interface CardEntityPickerProps
    extends Pick<
        EntityPickerSingleProps<number>,
        | "value"
        | "onChange"
        | "variant"
        | "indicator"
        | "searchPlaceholder"
        | "emptyMessage"
        | "listClassName"
        | "className"
        | "hideIcon"
    > {
    cards: readonly EntityOption[];
    /** Oculta o subtítulo ("Cartão de crédito"), útil quando todos os itens são cartões. */
    hideSubtitle?: boolean;
}

const CARD_LABEL = "Cartão de crédito";

/** Seletor de cartão baseado no `<EntityPicker />`. */
export function CardEntityPicker({
    cards,
    hideSubtitle = false,
    searchPlaceholder = "Buscar cartão...",
    emptyMessage = "Nenhum cartão encontrado",
    ...pickerProps
}: CardEntityPickerProps) {
    const items = useMemo<EntityPickerItem<number>[]>(
        () =>
            cards.map((card) => ({
                id: card.id,
                title: card.name,
                titleText: card.name,
                subtitle: hideSubtitle ? undefined : CARD_LABEL,
                icon: card.icon ?? "CreditCard",
                color: card.color,
                keywords: ["credit", CARD_LABEL.toLowerCase(), card.name, ""],
            })),
        [cards, hideSubtitle],
    );

    return <EntityPicker<number> {...pickerProps} items={items} searchPlaceholder={searchPlaceholder} emptyMessage={emptyMessage} />;
}
