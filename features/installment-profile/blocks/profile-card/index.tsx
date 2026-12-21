"use client";

import { useState } from "react";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import { InstallmentProfileCard } from "@/features/installment-profile/components/installment-profile-card";

/** Card do perfil com a opção de ocultar o valor. */
export function InstallmentProfileCardBlock({ profile, className }: { profile: InstallmentSummary; className?: string }) {
    const [isVisible, setIsVisible] = useState(true);

    return (
        <InstallmentProfileCard
            installment={profile}
            isVisible={isVisible}
            onToggleVisibility={() => setIsVisible((visible) => !visible)}
            className={className}
        />
    );
}
