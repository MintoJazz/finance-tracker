import type { DateRange } from "react-day-picker";
import type { FilterBadgeOption } from "@/components/filter-badges-carousel";
import type { CycleListItem } from "@/domain/cycles/models/cycle-list-item.schema";
import type { MacroHorizonInfo } from "@/domain/cycles/models/cycle-horizon.schema";
import type {
    RecurrenceCycleFilters,
    RecurrenceCyclesResult,
} from "@/modules/recurrences/models/schemas/recurrence-cycle-filters.schema";
import type { ArchiveRecurrenceModalProps } from "@/modules/recurrences/ui/views/archive-recurrence-modal/types";
import type { RestoreRecurrenceModalProps } from "@/modules/recurrences/ui/views/restore-recurrence-modal/types";
import type { RecurrenceDetails } from "@/modules/recurrences/models/schemas/recurrence-details.schema";
import type { RecurrenceCycleFilterBadgeKey } from "@/features/recurrence-profile/hooks/use-cycle-filters";

export interface RecurrenceProfileInput {
    balanceId: number;
    profile?: RecurrenceDetails | null;
    initialCyclesData?: RecurrenceCyclesResult | null;
}

export interface RecurrenceProfileDesktopProps {
    profile: RecurrenceDetails | null;
    isLoadingProfile: boolean;
    profileError: string | null;
    reloadProfile: () => Promise<void>;
    horizon: MacroHorizonInfo;
    cycles: CycleListItem[];
    isLoadingCycles: boolean;
    cyclesError: string | null;
    filters: RecurrenceCycleFilters;
    activeFilterCount: number;
    hasAnyFilter: boolean;
    activeFilterBadges: FilterBadgeOption<RecurrenceCycleFilterBadgeKey>[];
    dateRange?: DateRange;
    applyFilters: (updates: Partial<RecurrenceCycleFilters>) => void;
    onSelectDateRange: (range: DateRange | undefined) => void;
    onResetDateRange: () => void;
    onNavigateOffset: (targetOffset: number) => void;
    onPrevHorizon: (horizon: MacroHorizonInfo) => void;
    onNextHorizon: (horizon: MacroHorizonInfo) => void;
    clearFilters: () => void;
    isVisible: boolean;
    setIsVisible: (val: boolean | ((v: boolean) => boolean)) => void;
    onEditRecurrence?: () => void;
    onAdjustAmount?: () => void;
    onAdjustDeadlines?: () => void;
    onToggleActiveRecurrence?: () => void;
    onArchiveRecurrence?: () => void;
    archiveContext: ArchiveRecurrenceModalProps;
    onRestoreRecurrence?: () => void;
    restoreContext: RestoreRecurrenceModalProps;
    onOpenRecurrenceActions?: () => void;
    isRecurrenceActionsOpen: boolean;
    setIsRecurrenceActionsOpen: (open: boolean) => void;
}

export interface RecurrenceProfileMobileProps {
    profile: RecurrenceDetails | null;
    isLoadingProfile: boolean;
    profileError: string | null;
    reloadProfile: () => Promise<void>;
    horizon: MacroHorizonInfo;
    cycles: CycleListItem[];
    isLoadingCycles: boolean;
    cyclesError: string | null;
    filters: RecurrenceCycleFilters;
    activeFilterCount: number;
    hasAnyFilter: boolean;
    activeFilterBadges: FilterBadgeOption<RecurrenceCycleFilterBadgeKey>[];
    dateRange?: DateRange;
    applyFilters: (updates: Partial<RecurrenceCycleFilters>) => void;
    onSelectDateRange: (range: DateRange | undefined) => void;
    onResetDateRange: () => void;
    onNavigateOffset: (targetOffset: number) => void;
    onPrevHorizon: (horizon: MacroHorizonInfo) => void;
    onNextHorizon: (horizon: MacroHorizonInfo) => void;
    clearFilters: () => void;
    isVisible: boolean;
    setIsVisible: (val: boolean | ((v: boolean) => boolean)) => void;
    isFilterDrawerOpen: boolean;
    setIsFilterDrawerOpen: (open: boolean) => void;
    isRecurrenceActionsOpen: boolean;
    setIsRecurrenceActionsOpen: (open: boolean) => void;
    onEditRecurrence?: () => void;
    onAdjustAmount?: () => void;
    onAdjustDeadlines?: () => void;
    onToggleActiveRecurrence?: () => void;
    onArchiveRecurrence?: () => void;
    archiveContext: ArchiveRecurrenceModalProps;
    onRestoreRecurrence?: () => void;
    restoreContext: RestoreRecurrenceModalProps;
    onOpenRecurrenceActions?: () => void;
}
