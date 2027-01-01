"use client";

import { useState } from "react";
import { EntityIcon } from "@/components/entity-avatar";
import { HIDDEN_AMOUNT, PROFILE_AMOUNT_CLASS, ProfileHeader, ProfileHeaderFact } from "@/components/profile-header";
import type { RecurrenceDetails, RecurrenceFrequency } from "@/domain/recurrences/models/recurrence.schema";
import { RecurrenceStatusBadge } from "@/domain/recurrences/ui/components/recurrence-status-badge";
import { formatRecurrenceDue, RECURRENCE_FREQUENCY_LABELS } from "@/domain/recurrences/ui/themes/recurrence";
import { formatOptionalMoney } from "@/lib/formatters";

/** Recorrência acima dos ciclos, com a opção de ocultar o valor. */
export function RecurrenceProfileHeader({ profile }: { profile: RecurrenceDetails }) {
    const [isVisible, setIsVisible] = useState(true);
    const { name, icon, color, isActive, isArchived, category, frequency, currentAmount, direction } = profile;

    return (
        <ProfileHeader
            name={name}
            icon={<EntityIcon name={icon} size={24} />}
            color={color}
            subtitle={RECURRENCE_FREQUENCY_LABELS[frequency as RecurrenceFrequency] ?? frequency}
            badge={<RecurrenceStatusBadge item={profile} className="shrink-0" />}
            isMuted={isArchived || !isActive}
        >
            <ProfileHeaderFact
                label={direction === "CREDIT" ? "Recebimento recorrente" : "Cobrança recorrente"}
                visibility={{ isVisible, onToggle: () => setIsVisible((visible) => !visible) }}
                className={PROFILE_AMOUNT_CLASS}
            >
                {isVisible ? formatOptionalMoney(currentAmount) : HIDDEN_AMOUNT}
            </ProfileHeaderFact>
            <ProfileHeaderFact label="Vencimento">{formatRecurrenceDue(profile)}</ProfileHeaderFact>
            {category?.name && <ProfileHeaderFact label="Categoria">{category.name}</ProfileHeaderFact>}
        </ProfileHeader>
    );
}
