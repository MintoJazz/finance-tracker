import { CardSummary } from "@/modules/cards/models/card.schema";
import { BalanceAvatar } from "@/components/balance-avatar";
import { Badge } from "@/components/ui/badge";
import { formatMoney } from "@/lib/formatters";
import { Calendar } from "lucide-react";
import { cn } from "@/lib/utils";
import {
    ListItem,
    ListItemHeader,
    ListItemAvatar,
    ListItemContent,
    ListItemTitle,
    ListItemFooter,
    ListItemFooterLeft,
    ListItemFooterRight,
    ListItemFooterInfo
} from "@/components/list-item";

interface Props {
    card: CardSummary;
    onSelect?: () => void;
    className?: string;
}

export default function CardListItem({
    card,
    onSelect,
    className,
}: Props) {
    const { name, availableLimit, dueDay, closingDay, isArchived } = card;

    return (
        <ListItem onSelect={onSelect} className={cn(isArchived && "opacity-75", className)}>
            <ListItemHeader>
                <ListItemAvatar>
                    <BalanceAvatar name={name} isArchived={isArchived} size="md" />
                </ListItemAvatar>
                <ListItemContent>
                    <ListItemTitle>
                        <span className={cn("truncate font-medium text-foreground text-sm", isArchived && "text-muted-foreground")}>
                            {name}
                        </span>
                        {isArchived && (
                            <Badge variant="outline" className="text-muted-foreground">
                                Arquivado
                            </Badge>
                        )}
                    </ListItemTitle>
                </ListItemContent>
            </ListItemHeader>

            <ListItemFooter>
                <ListItemFooterLeft>
                    <ListItemFooterInfo icon={Calendar}>
                        Fecha dia {closingDay}
                    </ListItemFooterInfo>
                    <ListItemFooterInfo icon={Calendar}>
                        Vence dia {dueDay}
                    </ListItemFooterInfo>
                </ListItemFooterLeft>
                <ListItemFooterRight>
                    <span className={cn("font-medium font-mono tabular-nums text-foreground", isArchived && "text-muted-foreground")}>
                        {formatMoney(availableLimit)}
                    </span>
                </ListItemFooterRight>
            </ListItemFooter>
        </ListItem>
    );
}