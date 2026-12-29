import type { DateRange } from "react-day-picker";
import type { MacroHorizonInfo } from "@/domain/cycles/models/cycle-horizon.schema";

export interface HorizonShortcut {
    label: string;
    /** É o período aplicado agora. */
    isActive: boolean;
    onSelect: () => void;
}

/** Escolha de um período próprio, no lugar do horizonte. */
export interface HorizonPeriodControl {
    range?: DateRange;
    onSelect: (range: DateRange | undefined) => void;
    onReset: () => void;
    /** Períodos prontos, aplicados no toque. Sem eles, há só o calendário. */
    shortcuts?: HorizonShortcut[];
    /** Maior período aceito, em dias. Acima dele, o seletor avisa e não aplica. */
    maxDays?: number;
    /** Último mês do calendário. Sem ele, o calendário para em dezembro do ano atual. */
    lastMonth?: Date;
}

export interface HorizonNavigatorProps {
    horizon: MacroHorizonInfo;
    onPrev: () => void;
    onNext: () => void;
    isLoading?: boolean;
    /** Sem ele, o horizonte é só texto e a navegação fica nas setas. */
    period?: HorizonPeriodControl;
    className?: string;
}

export interface HorizonNavigatorMobileProps extends HorizonNavigatorProps {
    /** Sem ele, o botão de filtros não aparece. */
    onOpenFilters?: () => void;
    activeFilterCount?: number;
}
