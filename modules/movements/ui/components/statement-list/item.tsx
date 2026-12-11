import React from "react";
import { Calendar } from "lucide-react";
import { formatCivilDate } from "@/lib/formatters";
import { cn } from "@/lib/utils";
import type { MovementListItem } from "@/modules/movements/models/movement-list-item.schema";
import {
    ListItem,
    ListItemHeader,
    ListItemAvatar,
    ListItemContent,
    ListItemTitle,
    ListItemFooter,
    ListItemFooterLeft,
    ListItemFooterRight,
    ListItemFooterInfo,
} from "@/components/list-item";
import { KIND_ICONS } from "../../themes/statement-item";
import { StatementItemAvatar } from "../statement-item/statement-item-avatar";
import { StatementItemAmount } from "../statement-item/statement-item-amount";
import { StatementItemTitle } from "../statement-item/statement-item-title";

interface StatementListItemProps {
    item: MovementListItem;
    onSelect?: () => void;
    className?: string;
}

export function StatementListItem({ item, onSelect, className }: StatementListItemProps) {
    return (
        <ListItem onSelect={onSelect} className={cn(item.isReversed && "opacity-75", className)}>
            <ListItemHeader>
                <ListItemAvatar>
                    <StatementItemAvatar item={item} size="md" />
                </ListItemAvatar>
                <ListItemContent>
                    <ListItemTitle>
                        <StatementItemTitle item={item} />
                    </ListItemTitle>
                </ListItemContent>
            </ListItemHeader>

            <ListItemFooter>
                <ListItemFooterLeft>
                    <ListItemFooterInfo icon={Calendar}>
                        {formatCivilDate(item.date)}
                    </ListItemFooterInfo>
                    <ListItemFooterInfo icon={KIND_ICONS[item.kind]}>
                        {item.typeLabel}
                    </ListItemFooterInfo>
                </ListItemFooterLeft>
                <ListItemFooterRight>
                    <StatementItemAmount item={item} />
                </ListItemFooterRight>
            </ListItemFooter>
        </ListItem>
    );
}
