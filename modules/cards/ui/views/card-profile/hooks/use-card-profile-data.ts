"use client";

import type { CardDetails } from "@/domain/cards/models/card-details.schema";

/** O perfil vem da Server Page; some com a UI nova (etapa 6). */
export function useCardProfileData(_cardId: number, initialProfile?: CardDetails | null) {
    return { profile: initialProfile ?? null, isLoadingProfile: false, profileError: null as string | null };
}
