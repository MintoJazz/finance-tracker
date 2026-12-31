import { ArchivedSheet } from "@/components/archived/archived-sheet";
import { RouteSideDrawer } from "@/components/side-drawer";
import type { AdaptiveConfig } from "@/types/adaptive.types";
import { useArchivedModal, type ArchivedModalProps } from "./use-archived-modal";

/** Itens arquivados por cima da lista: drawer lateral no desktop, sheet em tela estreita. */
export const ArchivedModalConfig: AdaptiveConfig<ArchivedModalProps, ArchivedModalProps> = {
  views: {
    mobile: { hook: useArchivedModal, View: ArchivedSheet },
    desktop: { hook: useArchivedModal, View: RouteSideDrawer },
  },
};
