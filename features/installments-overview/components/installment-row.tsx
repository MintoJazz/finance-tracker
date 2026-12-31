import { AmountSpan } from "@/components/amount-span";
import { toPercent } from "@/components/entity-drawer";
import { MobileListRow } from "@/components/mobile-list";
import { getInstallmentStatus, isInstallmentPaid } from "@/domain/installments/core/installment-status";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import { formatInstallmentNextDue } from "@/domain/installments/ui/themes/installment";
import { InstallmentAvatar } from "@/domain/installments/ui/components/installment-avatar";
import { InstallmentStatusPill } from "@/domain/installments/ui/components/installment-status-badge";

interface Props {
    installment: InstallmentSummary;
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
 * - Só no painel: pago × total da compra (resumo), origem no mês a mês, parcelas pagas, data da compra
 * - Vínculo: cartão (em fatura) ou carteira (mês a mês, quando há uma) e categoria completa (pai › filha), esta sem destino
 */
export default function InstallmentListItem({ installment, className, onSelect }: Props) {
    const { name, installmentAmount, paidInstallments, totalInstallments } = installment;
    const paid = isInstallmentPaid(installment);
    const hasStatus = getInstallmentStatus(installment) !== "ACTIVE";

    return (
        <MobileListRow
            media={<InstallmentAvatar item={installment} size="md" />}
            title={name}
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
