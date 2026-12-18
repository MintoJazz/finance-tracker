import type { CardDetails } from "@/domain/cards/models/card-details.schema";
import type { CycleDetail } from "@/domain/cycles/models/cycle-detail.schema";
import type { CycleRange } from "@/domain/cycles/models/cycle-primitives.schema";
import type { MovementStatement } from "@/domain/movements/models/movement-list-item.schema";
import type { InvoiceDesktopSlice, InvoiceMobileSlice } from "@/features/card-profile/blocks/invoice/types";
import type { CardProfileBase } from "@/features/card-profile/hooks/use-card-profile";

export interface CardProfileInput {
  cardId: number;
  profile: CardDetails;
  initialDetail: CycleDetail | null;
  initialMovements: MovementStatement | null;
  /** Ciclo a que o extrato pertence, mesmo quando a URL não o diz. */
  range?: CycleRange;
}

type ProfileSlices = Omit<CardProfileBase, "invoice" | "navigation">;

export interface CardProfileDesktopProps extends ProfileSlices {
  invoice: InvoiceDesktopSlice;
}

export interface CardProfileMobileProps extends ProfileSlices {
  invoice: InvoiceMobileSlice;
}
