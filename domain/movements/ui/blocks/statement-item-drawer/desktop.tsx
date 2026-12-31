"use client";

import { SideDrawer } from "@/components/side-drawer";
import type { MovementListItem } from "@/domain/movements/models/movement-list-item.schema";
import { StatementItemDetails } from "./details";

interface Props {
    item: MovementListItem;
    isOpen: boolean;
    onClose: () => void;
}

/** Lançamento ao lado do extrato. */
export function StatementItemSideDrawer({ item, isOpen, onClose }: Props) {
    return (
        <SideDrawer isOpen={isOpen} onClose={onClose} title="Lançamento">
            <StatementItemDetails item={item} titleRender={<h3 />} />
        </SideDrawer>
    );
}
