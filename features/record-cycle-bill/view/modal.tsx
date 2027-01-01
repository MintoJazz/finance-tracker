"use client";

import { ViewContainer } from "@/components/adaptive";
import { ErrorView } from "@/components/error-view";
import type { ViewPort } from "@/types/adaptive.types";
import { useOpenedCycleBill, type LoadedCycleBill } from "../hooks/use-opened-cycle-bill";
import { CycleBillModalConfig } from ".";

interface Props extends LoadedCycleBill {
    initialViewport: ViewPort;
}

/** O formulário da conta, ou o motivo de o ciclo não poder mais ser registrado. */
export function CycleBillModal({ initialViewport, ...loaded }: Props) {
    const opened = useOpenedCycleBill(loaded);
    if (!opened.success) return <ErrorView title="Erro ao abrir a conta" error={opened.error} />;
    return <ViewContainer initialViewport={initialViewport} data={opened.data} {...CycleBillModalConfig} />;
}
