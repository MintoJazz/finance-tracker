"use client";

import { createContext, useContext } from "react";

/** Linha da simulação com o drawer aberto. Só um por vez, e quem decide é o quadro, que também abre o ciclo e as recorrências. */
export interface SimulationRowDrawers {
    openKey: string | null;
    isOpen: boolean;
    onOpen: (key: string) => void;
    onClose: () => void;
}

const SimulationRowDrawersContext = createContext<SimulationRowDrawers | null>(null);

export const SimulationRowDrawersProvider = SimulationRowDrawersContext.Provider;

/** Drawer da linha `rowKey`: `isMounted` continua enquanto ele fecha. */
export function useSimulationRowDrawer(rowKey: string) {
    const drawers = useContext(SimulationRowDrawersContext);
    if (!drawers) throw new Error("useSimulationRowDrawer deve ser usado dentro de um SimulationRowDrawersProvider.");
    const isMounted = drawers.openKey === rowKey;

    return {
        isMounted,
        isOpen: isMounted && drawers.isOpen,
        onOpen: () => drawers.onOpen(rowKey),
        onClose: drawers.onClose,
    };
}
