import type { WalletDetails } from "@/domain/wallets/models/wallet-details.schema";
import type { WalletProfileBase } from "@/features/wallet-profile/hooks/use-wallet-profile";
import type {
  MovementListItem,
  MovementStatement,
  MovementTypeOption,
} from "@/modules/movements/models/movement-list-item.schema";
import type { Page } from "@/types/pagination.types";

export interface WalletProfileInput {
  profile: WalletDetails;
  initialMovements: MovementStatement | null;
}

export interface WalletProfileDesktopProps extends WalletProfileBase {
  movementsData: Page<MovementListItem> | null;
  typeOptions: MovementTypeOption[];
  isLoadingMovements: boolean;
  movementsError: string | null;
  paginationContext: {
    setPage: (pageIndex: number) => void;
    setPageSize: (size: number) => void;
  };
}

export interface WalletProfileMobileProps extends WalletProfileBase {
  items: MovementListItem[];
  typeOptions: MovementTypeOption[];
  total: number;
  hasMore: boolean;
  isLoadingMovements: boolean;
  isLoadingMore: boolean;
  movementsError: string | null;
  sentinelRef: (node: HTMLDivElement | null) => void;
  isFilterDrawerOpen: boolean;
  setIsFilterDrawerOpen: (open: boolean) => void;
}
