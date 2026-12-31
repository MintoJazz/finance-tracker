"use client";

import { useState } from "react";
import { Wallet } from "lucide-react";
import { ArchivedBadge } from "@/components/archived/archived-badge";
import { HIDDEN_AMOUNT, PROFILE_AMOUNT_CLASS, ProfileHeader, ProfileHeaderFact } from "@/components/profile-header";
import type { WalletDetails } from "@/domain/wallets/models/wallet-details.schema";
import { getWalletProfileBalanceClass } from "@/domain/wallets/ui/themes/balance";
import { formatInstant, formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";

/** Carteira acima do extrato, com a opção de ocultar o saldo. */
export function WalletProfileHeader({ profile }: { profile: WalletDetails }) {
  const [isVisible, setIsVisible] = useState(true);
  const { name, isArchived, amount, createdAt } = profile;

  return (
    <ProfileHeader
      name={name}
      icon={<Wallet />}
      subtitle={isArchived ? "Carteira arquivada" : "Carteira"}
      badge={isArchived && <ArchivedBadge feminine size="sm" />}
      isMuted={isArchived}
    >
      <ProfileHeaderFact
        label="Saldo atual"
        visibility={{ isVisible, onToggle: () => setIsVisible((visible) => !visible) }}
        className={cn(PROFILE_AMOUNT_CLASS, getWalletProfileBalanceClass(amount))}
      >
        {isVisible ? formatMoney(amount) : HIDDEN_AMOUNT}
      </ProfileHeaderFact>
      <ProfileHeaderFact label="Criada em">{formatInstant(createdAt)}</ProfileHeaderFact>
    </ProfileHeader>
  );
}
