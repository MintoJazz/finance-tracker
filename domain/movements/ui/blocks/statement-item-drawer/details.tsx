import type { ReactElement } from "react";
import { DrawerHeader, EntityDrawer, type DrawerHeaderValueTone } from "@/components/entity-drawer";
import { StatusPill } from "@/components/status-pill";
import type { MovementListItem } from "@/domain/movements/models/movement-list-item.schema";
import { formatCivilDate, formatMoney } from "@/lib/formatters";
import { StatementItemAvatar } from "../../components/statement-item-avatar";
import { AccountLinkDetails, AccountLinks } from "../../references/account-links";
import { resolveAmountAppearance } from "../../themes/statement-item";

/** Só o que é favorável à conta ganha cor (e sinal); estornado fica sem destaque. */
function statementValueTone(item: MovementListItem): DrawerHeaderValueTone {
    if (item.isReversed) return "muted";
    return item.favorable ? "success" : "neutral";
}

interface Props {
    item: MovementListItem;
    /** Elemento do nome, quando o título do drawer é outro. */
    titleRender?: ReactElement;
}

/** Lançamento por inteiro: na gaveta do mobile e no drawer lateral do desktop. */
export function StatementItemDetails({ item, titleRender }: Props) {
    return (
        <>
            <DrawerHeader>
                <DrawerHeader.Leading>
                    <StatementItemAvatar item={item} size="xl" />
                </DrawerHeader.Leading>
                <DrawerHeader.Title render={titleRender}>{item.title}</DrawerHeader.Title>
                <DrawerHeader.Value
                    tone={statementValueTone(item)}
                    className={item.isReversed ? "line-through" : undefined}
                >
                    {resolveAmountAppearance(item).prefix}
                    {formatMoney(item.amount)}
                </DrawerHeader.Value>
                <DrawerHeader.Meta>
                    <DrawerHeader.Context>{item.typeLabel}</DrawerHeader.Context>
                    {item.isReversed && (
                        <DrawerHeader.Badge>
                            <StatusPill tone="neutral">Estornada</StatusPill>
                        </DrawerHeader.Badge>
                    )}
                </DrawerHeader.Meta>
            </DrawerHeader>

            <EntityDrawer.Details>
                <EntityDrawer.Detail label="Data">{formatCivilDate(item.date)}</EntityDrawer.Detail>
                <EntityDrawer.Detail label="Tipo">{item.typeLabel}</EntityDrawer.Detail>
                <AccountLinkDetails links={item.links} />
            </EntityDrawer.Details>

            <AccountLinks links={item.links} />
        </>
    );
}
