import { WalletSummary } from "@/modules/wallets/models/wallet.schema";
import { AmountSpan } from "@/components/amount-span";
import { Badge } from "@/components/ui/badge";
import { formatDate } from "@/lib/formatters";
import { Calendar } from "lucide-react";
import { cn } from "@/lib/utils";
import BalanceAvatar from "@/components/balance-avatar";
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
    wallet: WalletSummary;
    className?: string;
    onSelect?: () => void;
}

export default function WalletListItem({
    wallet,
    className,
    onSelect,
}: Props) {
    const { name, amount, lastActivityAt, isArchived } = wallet;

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
                                Arquivada
                            </Badge>
                        )}
                    </ListItemTitle>
                </ListItemContent>
            </ListItemHeader>
            <ListItemFooter>
                <ListItemFooterLeft>
                    <ListItemFooterInfo icon={Calendar}>
                        {lastActivityAt
                            ? `Última atividade: ${formatDate(new Date(lastActivityAt))}`
                            : "Sem atividade recente"}
                    </ListItemFooterInfo>
                </ListItemFooterLeft>
                <ListItemFooterRight>
                    <AmountSpan
                        amount={amount}
                        isNegative={amount < 0}
                        isPositive={amount > 0}
                        isCancelled={isArchived}
                    />
                </ListItemFooterRight>
            </ListItemFooter>
        </ListItem>
    );
}