import { Calendar, Repeat } from "lucide-react";
import { AmountSpan } from "@/components/amount-span";
import {
    ListItem,
    ListItemAvatar,
    ListItemContent,
    ListItemFooter,
    ListItemFooterInfo,
    ListItemFooterLeft,
    ListItemFooterRight,
    ListItemHeader,
    ListItemSubtitle,
    ListItemTitle,
} from "@/components/list-item";
import { cn } from "@/lib/utils";
import type { RecurrenceListItem as RecurrenceListItemType } from "@/modules/recurrences/models/schemas/recurrence-item.schema";
import {
    formatRecurrenceDue,
    RECURRENCE_FREQUENCY_LABELS,
} from "@/modules/recurrences/ui/themes/recurrence.themes";
import { RecurrenceAvatar } from "../recurrence-avatar";
import { RecurrenceStatusBadge } from "../recurrence-status-badge";

interface Props {
    recurrence: RecurrenceListItemType;
    className?: string;
    onSelect?: () => void;
}

export default function RecurrenceListItem({
    recurrence,
    className,
    onSelect,
}: Props) {
    const { name, direction, frequency, currentAmount, isActive, category } =
        recurrence;

    return (
        <ListItem
            onSelect={onSelect}
            className={cn(!isActive && "opacity-75", className)}
        >
            <ListItemHeader>
                <ListItemAvatar>
                    <RecurrenceAvatar item={recurrence} size="md" />
                </ListItemAvatar>
                <ListItemContent>
                    <ListItemTitle>
                        <span
                            className={cn(
                                "truncate font-medium text-foreground text-sm",
                                !isActive && "text-muted-foreground"
                            )}
                            title={name}
                        >
                            {name}
                        </span>
                        <RecurrenceStatusBadge
                            item={recurrence}
                            className="shrink-0"
                        />
                    </ListItemTitle>
                    <ListItemSubtitle>
                        {category?.name ?? "Sem categoria"}
                    </ListItemSubtitle>
                </ListItemContent>
            </ListItemHeader>

            <ListItemFooter>
                <ListItemFooterLeft>
                    <ListItemFooterInfo icon={Repeat}>
                        {RECURRENCE_FREQUENCY_LABELS[frequency]}
                    </ListItemFooterInfo>
                    <ListItemFooterInfo icon={Calendar}>
                        {formatRecurrenceDue(recurrence, { withPrefix: true })}
                    </ListItemFooterInfo>
                </ListItemFooterLeft>
                <ListItemFooterRight>
                    <AmountSpan
                        amount={currentAmount}
                        isPositive={isActive && direction === "CREDIT"}
                        isNegative={isActive && direction === "DEBIT"}
                        isCancelled={!isActive}
                    />
                </ListItemFooterRight>
            </ListItemFooter>
        </ListItem>
    );
}

