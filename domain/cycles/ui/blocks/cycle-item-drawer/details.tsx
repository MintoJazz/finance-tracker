import type { ReactElement } from "react";
import { DrawerHeader, EntityDrawer } from "@/components/entity-drawer";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import { CycleAvatar, CycleStatusPill } from "@/domain/cycles/ui/components/cycle-list/item";
import { CyclePaymentSummary } from "@/domain/cycles/ui/components/cycle-list/payment-summary";
import { AccountLinkDetails, AccountLinks } from "@/domain/movements/ui/references/account-links";
import { formatCivilDate, formatMoney, formatOptionalMoney } from "@/lib/formatters";
import { toAgreementLink } from "../../themes/cycle-agreement";
import { CYCLE_AGREEMENT_TYPE_LABELS, resolveCycleAmountTone, resolveCycleMainAmount } from "../../themes/cycle-status";

interface Props {
    item: CycleListItem;
    /** Rótulo do valor principal no vocabulário de quem usa (ex.: "Valor previsto"). */
    amountLabel: string;
    /** Elemento do nome, quando o título do drawer é outro. */
    titleRender?: ReactElement;
}

function Money({ value }: { value: number }) {
    return <span className="font-mono tabular-nums">{formatMoney(value)}</span>;
}

/**
 * Ciclo por inteiro, na gaveta do mobile e no drawer lateral do desktop. O cabeçalho mostra o valor do ciclo
 * ou, no pago em parte, o que falta; o resumo complementa com o pago (DIR-DOM-036: pago e transferido nunca se
 * somam). Sem pagamento por ciclo (`paid` nulo), o em aberto também não aparece: a dívida está na conta ligada.
 */
export function CycleItemDetails({ item, amountLabel, titleRender }: Props) {
    const agreementLink = toAgreementLink(item);
    const main = resolveCycleMainAmount(item);

    return (
        <>
            <DrawerHeader>
                <DrawerHeader.Leading>
                    <CycleAvatar item={item} size="xl" />
                </DrawerHeader.Leading>
                <DrawerHeader.Title render={titleRender}>{item.title}</DrawerHeader.Title>
                <DrawerHeader.Value tone={resolveCycleAmountTone(item)}>
                    {formatOptionalMoney(main.amount)}
                </DrawerHeader.Value>
                <DrawerHeader.Meta>
                    <DrawerHeader.Context>
                        {main.total !== null && "Em aberto · "}
                        {item.dueDate ? `Venc. ${formatCivilDate(item.dueDate)}` : "Sem vencimento"}
                    </DrawerHeader.Context>
                    <DrawerHeader.Badge>
                        <CycleStatusPill item={item} />
                    </DrawerHeader.Badge>
                </DrawerHeader.Meta>
            </DrawerHeader>

            {item.paid !== null && <CyclePaymentSummary item={item} paid={item.paid} />}

            <EntityDrawer.Details>
                {item.agreement && (
                    <EntityDrawer.Detail label="Acordo">
                        {[CYCLE_AGREEMENT_TYPE_LABELS[item.agreement.type], item.subtitle]
                            .filter(Boolean)
                            .join(" • ")}
                    </EntityDrawer.Detail>
                )}
                <EntityDrawer.Detail label={amountLabel}>
                    {item.amount === null ? "A informar ao pagar" : <Money value={item.amount} />}
                </EntityDrawer.Detail>
                <EntityDrawer.Detail label="Vigência">
                    {formatCivilDate(item.from)} a {formatCivilDate(item.to)}
                </EntityDrawer.Detail>
                {item.transferred !== null && (
                    <EntityDrawer.Detail label="Transferido">
                        <Money value={item.transferred} />
                    </EntityDrawer.Detail>
                )}
                <AccountLinkDetails links={item.links} />
            </EntityDrawer.Details>

            <AccountLinks links={agreementLink ? [agreementLink, ...item.links] : item.links} />
        </>
    );
}
