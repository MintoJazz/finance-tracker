"use client";

import { MobileList } from "@/components/mobile-list";
import { useState } from "react";
import { cn } from "@/lib/utils";
import type { Page } from "@/types/pagination.types";
import type { InstallmentSummary } from "@/domain/installments/models/installment.schema";
import {
    InstallmentActionsDrawer,
    type InstallmentActionContext,
} from "@/features/installments-overview/components/installment-drawer";
import EmptyInstallmentList from "@/features/installments-overview/components/empty-installment-list";
import InstallmentListItem from "@/features/installments-overview/components/installment-row";

interface Props {
    data: Page<InstallmentSummary> | InstallmentSummary[];
    actionContext: InstallmentActionContext;
    hasFilters?: boolean;
    onClearFilters?: () => void;
    className?: string;
}

export default function InstallmentList({
    data,
    actionContext,
    hasFilters = false,
    onClearFilters,
    className,
}: Props) {
    const items = Array.isArray(data) ? data : data.data;
    const [activeInstallment, setActiveInstallment] =
        useState<InstallmentSummary | null>(null);

    if (items.length === 0) {
        return (
            <div className={cn("px-4", className)}>
                <EmptyInstallmentList
                    hasFilters={hasFilters}
                    onClearFilters={onClearFilters}
                />
            </div>
        );
    }

    return (
        <MobileList className={className}>
            {items.map((installment) => (
                <InstallmentListItem
                    key={installment.id}
                    installment={installment}
                    onSelect={() => setActiveInstallment(installment)}
                />
            ))}

            <InstallmentActionsDrawer
                open={Boolean(activeInstallment)}
                onOpenChange={(open) => {
                    if (!open) setActiveInstallment(null);
                }}
                installment={activeInstallment}
                context={actionContext}
                trigger={null}
            />
        </MobileList>
    );
}
