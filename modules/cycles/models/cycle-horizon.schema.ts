/** Bloco de tempo exibido pela lista de ciclos e para onde dá para navegar a partir dele (DIR-ARQ-001). */
export interface MacroHorizonInfo {
    label: string; // ex: "2026", "2020 – 2029", "01/01/2026 – 31/12/2026"
    offset: number;
    canPrev: boolean;
    canNext: boolean;
    prevOffset: number;
    nextOffset: number;
    from?: string;
    to?: string;
    isCustom?: boolean;
    hasPagination?: boolean;
}
