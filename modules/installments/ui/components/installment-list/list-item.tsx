import { AmountSpan } from "@/components/amount-span";
import { toPercent } from "@/components/entity-drawer";
import { MobileListRow } from "@/components/mobile-list";
import {
    getInstallmentStatus,
    isInstallmentPaid,
    type InstallmentListItem as InstallmentListItemType,
} from "@/modules/installments/models/schemas/installment-item.schema";
import { formatInstallmentNextDue } from "@/modules/installments/ui/themes/installment.themes";
import { InstallmentAvatar } from "../installment-avatar";
import { InstallmentStatusPill } from "../installment-status-badge";

interface Props {
    installment: InstallmentListItemType;
    className?: string;
    onSelect?: () => void;
}

/**
 * Linha × painel (DIR-UX-012)
 * - Meta: próximo vencimento ("Próx. 10/01/2027") ou "Quitado"
 * - Valor: valor da parcela vigente
 * - Legenda: situação (atrasado, quitado); sem situação, o andamento ("3 de 10")
 * - Barra: parcelas pagas
 * - Imagem/cor: ícone e cor da categoria
 * - Só no painel: pago × total da compra (resumo), categoria, origem (cartão ou mês a mês), parcelas pagas, data da compra
 */
export default function InstallmentListItem({ installment, className, onSelect }: Props) {
    const { description, installmentAmount, paidInstallments, totalInstallments } = installment;
    const paid = isInstallmentPaid(installment);
    const hasStatus = getInstallmentStatus(installment) !== "ACTIVE";

    return (
        <MobileListRow
            media={<InstallmentAvatar item={installment} size="md" />}
            title={description}
            meta={formatInstallmentNextDue(installment, { withPrefix: true })}
            value={<AmountSpan amount={installmentAmount} isNegative={!paid} isCancelled={paid} />}
            caption={
                hasStatus ? (
                    <InstallmentStatusPill item={installment} />
                ) : (
                    `${paidInstallments} de ${totalInstallments}`
                )
            }
            progress={paid ? null : toPercent(paidInstallments, totalInstallments)}
            dimmed={paid}
            onSelect={onSelect}
            className={className}
        />
    );
}
