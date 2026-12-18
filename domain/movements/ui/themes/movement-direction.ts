import type { MovementEntryDirection } from "@/domain/movements/models/movement-entry.schema";

interface MovementDirectionThemeConfig {
    label: string
}

export const MOVEMENT_DIRECTION_THEMES: Record<MovementEntryDirection|'ALL', MovementDirectionThemeConfig> = {
    ALL: { label: 'Todas' },
    CREDIT: { label: 'Entradas' },
    DEBIT: { label: 'Saídas' }
}