"use client";

import { useState } from "react";
import { CreditCard } from "lucide-react";
import { ArchivedBadge } from "@/components/archived/archived-badge";
import { HIDDEN_AMOUNT, PROFILE_AMOUNT_CLASS, ProfileHeader, ProfileHeaderFact } from "@/components/profile-header";
import { Progress } from "@/components/ui/progress";
import { limitUsage } from "@/domain/cards/core/card-limit";
import type { CardDetails } from "@/domain/cards/models/card-details.schema";
import { formatMoney } from "@/lib/formatters";

/** Cartão acima da fatura, com o uso do limite e a opção de ocultar os valores. */
export function CardProfileHeader({ profile }: { profile: CardDetails }) {
  const [isVisible, setIsVisible] = useState(true);
  const { name, isArchived, closingDay, dueDay, limit, usedLimit, availableLimit } = profile;
  const { percentage, isHighUsage } = limitUsage(limit, usedLimit);
  const money = (value: number) => (isVisible ? formatMoney(value) : HIDDEN_AMOUNT);

  return (
    <ProfileHeader
      name={name}
      icon={<CreditCard />}
      subtitle={`Fecha dia ${closingDay} • Vence dia ${dueDay}`}
      badge={isArchived && <ArchivedBadge size="sm" />}
      isMuted={isArchived}
      footer={
        <Progress
          value={percentage}
          aria-label="Limite usado"
          trackClassName="h-1.5"
          indicatorClassName={isHighUsage ? "bg-amber-500 dark:bg-amber-400" : undefined}
        />
      }
    >
      <ProfileHeaderFact
        label="Limite disponível"
        visibility={{ isVisible, onToggle: () => setIsVisible((visible) => !visible) }}
        className={PROFILE_AMOUNT_CLASS}
      >
        {money(availableLimit)}
      </ProfileHeaderFact>
      <ProfileHeaderFact label="Usado" className={PROFILE_AMOUNT_CLASS}>
        {money(usedLimit)}
      </ProfileHeaderFact>
      <ProfileHeaderFact label="Limite total" className={PROFILE_AMOUNT_CLASS}>
        {money(limit)}
      </ProfileHeaderFact>
    </ProfileHeader>
  );
}
