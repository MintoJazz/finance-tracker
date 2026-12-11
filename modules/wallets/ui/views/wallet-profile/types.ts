import { Page } from "@/types/pagination.types";
import { WalletProfile } from "@/modules/wallets/models/wallet-profile.schema";
import { WalletMovementFilters } from "@/modules/movements/models/wallet-movement.schema";
import type {
    MovementListItem,
    MovementStatement,
    MovementTypeOption,
} from "@/modules/movements/models/movement-list-item.schema";
import { ArchiveWalletModalProps } from "../archive-wallet-modal/types";
import { RestoreWalletModalProps } from "../restore-wallet-modal/types";
import { WalletActionContext } from "../../components/wallet-actions-drawer";
import type { StatementItemActionContext } from "@/modules/movements/ui";

export interface WalletProfileInput {
    walletId: number;
    profile?: WalletProfile | null;
    initialMovements?: MovementStatement | null;
}

export interface WalletProfileDesktopProps {
    profile: WalletProfile | null;
    isLoadingProfile: boolean;
    profileError: string | null;
    reloadProfile: () => Promise<void>;
    walletActionsContext: WalletActionContext;
    archiveContext: ArchiveWalletModalProps;
    restoreContext: RestoreWalletModalProps;
    movementsData: Page<MovementListItem> | null;
    typeOptions: MovementTypeOption[];
    isLoadingMovements: boolean;
    movementsError: string | null;
    reloadMovements: () => Promise<void>;
    movementActionContext: StatementItemActionContext;
    filters: WalletMovementFilters;
    activeFilterCount: number;
    applyFilters: (updates: Partial<WalletMovementFilters>) => void;
    clearFilters: () => void;
    paginationContext: {
        setPage: (pageIndex: number) => void;
        setPageSize: (size: number) => void;
    };
}

export interface WalletProfileMobileProps {
    profile: WalletProfile | null;
    isLoadingProfile: boolean;
    profileError: string | null;
    reloadProfile: () => Promise<void>;
    walletActionsContext: WalletActionContext;
    archiveContext: ArchiveWalletModalProps;
    restoreContext: RestoreWalletModalProps;
    items: MovementListItem[];
    typeOptions: MovementTypeOption[];
    total: number;
    hasMore: boolean;
    isLoadingMovements: boolean;
    isLoadingMore: boolean;
    movementsError: string | null;
    reloadMovements: () => Promise<void>;
    loadMore: () => Promise<void>;
    sentinelRef: (node: HTMLDivElement | null) => void;
    movementActionContext: StatementItemActionContext;
    filters: WalletMovementFilters;
    activeFilterCount: number;
    applyFilters: (updates: Partial<WalletMovementFilters>) => void;
    clearFilters: () => void;
    isFilterDrawerOpen: boolean;
    setIsFilterDrawerOpen: (open: boolean) => void;
}
