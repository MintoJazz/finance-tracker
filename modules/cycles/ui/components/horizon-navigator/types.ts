import type { DateRange } from "react-day-picker";
import type { MacroHorizonInfo } from "@/modules/cycles/models/cycle-horizon.schema";

/** Escolha de um período próprio, no lugar do horizonte. */
export interface HorizonPeriodControl {
    range?: DateRange;
    onSelect: (range: DateRange | undefined) => void;
    onReset: () => void;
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
