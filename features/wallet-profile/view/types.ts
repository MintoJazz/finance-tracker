import type {
  StatementDesktopSlice,
  StatementInitialData,
  StatementMobileSlice,
} from "@/features/wallet-profile/blocks/statement/types";
import type { WalletProfileBase } from "@/features/wallet-profile/hooks/use-wallet-profile";
import type { WalletDetails } from "@/domain/wallets/models/wallet-details.schema";

export interface WalletProfileInput {
  profile: WalletDetails;
  initialMovements: StatementInitialData | null;
}

type ProfileSlices = Omit<WalletProfileBase, "statement" | "navigation">;

export interface WalletProfileDesktopProps extends ProfileSlices {
  statement: StatementDesktopSlice;
}

export interface WalletProfileMobileProps extends ProfileSlices {
  statement: StatementMobileSlice;
}
