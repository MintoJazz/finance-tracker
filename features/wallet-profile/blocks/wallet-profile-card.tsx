"use client";

import { Eye, EyeOff, Wallet } from "lucide-react";
import { useState } from "react";
import { ArchivedBadge } from "@/components/archived/archived-badge";
import {
  ProfileCard,
  ProfileCardAvatar,
  ProfileCardBanner,
  ProfileCardContent,
} from "@/components/profile-card";
import type { WalletDetails } from "@/domain/wallets/models/wallet-details.schema";
import { getWalletProfileBalanceClass } from "@/domain/wallets/ui/themes/balance";
import { getHashColorStyle } from "@/lib/avatar-utils";
import { formatInstant, formatMoney } from "@/lib/formatters";
import { cn } from "@/lib/utils";

interface Props {
  profile: WalletDetails;
  className?: string;
  /** Seções abaixo do saldo (no desktop, os filtros do extrato). */
  children?: React.ReactNode;
}

export function WalletProfileCard({ profile, className, children }: Props) {
  const [isVisible, setIsVisible] = useState(true);
  const hashStyle = getHashColorStyle(profile.name);

  return (
    <ProfileCard isArchived={profile.isArchived} className={className}>
      <ProfileCardBanner style={{ backgroundColor: hashStyle.backgroundColor }}>
        <ProfileCardAvatar style={{ borderColor: hashStyle.color }} isArchived={profile.isArchived}>
          <Wallet className="size-6 text-muted-foreground stroke-[1.75]" color={hashStyle.color} />
        </ProfileCardAvatar>
      </ProfileCardBanner>
      <ProfileCardContent>
        <div className="flex flex-col items-center justify-center text-center gap-0.5">
          <div className="flex items-center justify-center gap-1.5 max-w-full">
            <h2 className="text-base sm:text-lg font-semibold tracking-tight text-foreground truncate">
              {profile.name}
            </h2>
            {profile.isArchived && <ArchivedBadge feminine size="sm" />}
          </div>
          <span className="text-[11px] sm:text-xs text-muted-foreground">
            {profile.isArchived ? "Carteira arquivada" : `Criada em ${formatInstant(profile.createdAt)}`}
          </span>
        </div>

        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wider">
              Meus saldos
            </span>
            <button
              type="button"
              onClick={() => setIsVisible((v) => !v)}
              className="text-muted-foreground hover:text-foreground cursor-pointer p-0.5 rounded-full transition-colors"
              aria-label={isVisible ? "Ocultar saldo" : "Mostrar saldo"}
            >
              {isVisible ? (
                <Eye className="size-3.5 sm:size-4" />
              ) : (
                <EyeOff className="size-3.5 sm:size-4" />
              )}
            </button>
          </div>
          <div
            className={cn(
              "text-2xl sm:text-[26px] font-bold tracking-tight tabular-nums transition-colors",
              getWalletProfileBalanceClass(profile.amount),
              profile.isArchived && "opacity-75",
            )}
          >
            {isVisible ? formatMoney(profile.amount) : "R$ ••••••"}
          </div>
        </div>
      </ProfileCardContent>
      {children}
    </ProfileCard>
  );
}
