"use client";

import { useState } from "react";
import Link from "next/link";
import { ArchivedBadge } from "@/components/archived/archived-badge";
import { EntityIcon } from "@/components/entity-avatar";
import { HIDDEN_AMOUNT, PROFILE_AMOUNT_CLASS, ProfileHeader, ProfileHeaderFact } from "@/components/profile-header";
import { Progress } from "@/components/ui/progress";
import { getRemainingAmount } from "@/domain/installments/core/installment-status";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import { InstallmentStatusBadge } from "@/domain/installments/ui/components/installment-status-badge";
import { formatInstallmentNextDue, INSTALLMENT_TYPE_LABELS } from "@/domain/installments/ui/themes/installment";
import { formatCivilDate, formatMoney } from "@/lib/formatters";
import { cardHref } from "@/lib/routes";

/** Parcelamento acima das parcelas, com o que já foi pago e a opção de ocultar o valor. */
export function InstallmentProfileHeader({ profile }: { profile: InstallmentSummary }) {
    const [isVisible, setIsVisible] = useState(true);
    const { name, icon, color, type, card, category, isArchived, paidInstallments, totalInstallments, endsAt } = profile;

    return (
        <ProfileHeader
            name={name}
            icon={<EntityIcon name={icon} size={24} />}
            color={color}
            subtitle={
                <>
                    {INSTALLMENT_TYPE_LABELS[type]}
                    {card && (
                        <>
                            {" • "}
                            <Link href={cardHref(card.id)} className="underline underline-offset-2 hover:text-foreground">
                                {card.name}
                            </Link>
                        </>
                    )}
                    {category && ` • ${category.name}`}
                </>
            }
            badge={
                isArchived ? <ArchivedBadge size="sm" /> : <InstallmentStatusBadge item={profile} className="shrink-0" />
            }
            isMuted={isArchived}
            footer={
                <div className="flex flex-col gap-1.5">
                    <Progress
                        value={paidInstallments}
                        max={Math.max(1, totalInstallments)}
                        trackClassName="h-1.5"
                        aria-label="Parcelas pagas"
                    />
                    <span className="text-xs text-muted-foreground tabular-nums">
                        {paidInstallments} de {totalInstallments} pagas
                    </span>
                </div>
            }
        >
            <ProfileHeaderFact
                label="Saldo devedor"
                visibility={{ isVisible, onToggle: () => setIsVisible((visible) => !visible) }}
                className={PROFILE_AMOUNT_CLASS}
            >
                {isVisible ? formatMoney(getRemainingAmount(profile)) : HIDDEN_AMOUNT}
            </ProfileHeaderFact>
            <ProfileHeaderFact label="Próximo vencimento">{formatInstallmentNextDue(profile)}</ProfileHeaderFact>
            <ProfileHeaderFact label="Término">{endsAt ? formatCivilDate(endsAt) : "—"}</ProfileHeaderFact>
        </ProfileHeader>
    );
}
