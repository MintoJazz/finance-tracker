"use client";

import * as React from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

export interface OperationFrameProps {
    open: boolean;
    onClose: () => void;
    onOpenChangeComplete?: (open: boolean) => void;
    children: React.ReactNode;
}

/** Moldura do assistente no desktop: um modal com uma seção por passo. */
export function OperationFrameDesktop({ open, onClose, onOpenChangeComplete, children }: OperationFrameProps) {
    return (
        <Dialog open={open} onOpenChange={(next) => !next && onClose()} onOpenChangeComplete={onOpenChangeComplete}>
            <DialogContent className="flex max-h-[88dvh] flex-col gap-0 overflow-hidden p-5 sm:max-w-160 md:max-w-2xl">
                <DialogHeader className="sr-only">
                    <DialogTitle>Nova Operação Financeira</DialogTitle>
                    <DialogDescription>Preencha os passos da operação financeira.</DialogDescription>
                </DialogHeader>
                {children}
            </DialogContent>
        </Dialog>
    );
}
