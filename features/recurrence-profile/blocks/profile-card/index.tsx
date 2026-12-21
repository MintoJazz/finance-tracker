"use client";

import { useState, type ReactNode } from "react";
import type { RecurrenceDetails } from "@/domain/recurrences/models/recurrence.schema";
import { RecurrenceProfileCard } from "@/features/recurrence-profile/components/recurrence-profile-card";

interface Props {
    profile: RecurrenceDetails;
    className?: string;
    /** Seção abaixo do valor (no desktop, os filtros dos ciclos). */
    children?: ReactNode;
}

/** Card do perfil com a opção de ocultar o valor. */
export function RecurrenceProfileCardBlock({ profile, className, children }: Props) {
    const [isVisible, setIsVisible] = useState(true);

    return (
        <div className="flex flex-col rounded-xl border border-border/80 bg-card overflow-hidden shadow-2xs">
            <RecurrenceProfileCard
                recurrence={profile}
                isVisible={isVisible}
                onToggleVisibility={() => setIsVisible((v) => !v)}
                className={className}
            />
            {children}
        </div>
    );
}
