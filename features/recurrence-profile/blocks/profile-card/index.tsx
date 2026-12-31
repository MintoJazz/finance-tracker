"use client";

import { useState } from "react";
import type { RecurrenceDetails } from "@/domain/recurrences/models/recurrence.schema";
import { RecurrenceProfileCard } from "@/features/recurrence-profile/components/recurrence-profile-card";

interface Props {
    profile: RecurrenceDetails;
    className?: string;
}

/** Card do perfil com a opção de ocultar o valor. */
export function RecurrenceProfileCardBlock({ profile, className }: Props) {
    const [isVisible, setIsVisible] = useState(true);

    return (
        <div className="flex flex-col rounded-xl border border-border/80 bg-card overflow-hidden shadow-2xs">
            <RecurrenceProfileCard
                recurrence={profile}
                isVisible={isVisible}
                onToggleVisibility={() => setIsVisible((v) => !v)}
                className={className}
            />
        </div>
    );
}
