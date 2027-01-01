"use client";

import * as React from "react";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";

interface OperationFrameProps {
    open: boolean;
    onClose: () => void;
    onOpenChangeComplete?: (open: boolean) => void;
    children: React.ReactNode;
}

/** Moldura do assistente no mobile: uma gaveta com uma página por tela de passo. */
export function OperationFrameMobile({ open, onClose, onOpenChangeComplete, children }: OperationFrameProps) {
    return (
        <Drawer open={open} onOpenChange={(next) => !next && onClose()} onOpenChangeComplete={onOpenChangeComplete} showSwipeHandle>
            <DrawerContent className="max-h-[calc(100dvh-calc(var(--drawer-inset,0px)*2))] data-[swipe-axis=y]:[--drawer-content-max-height:calc(100dvh-calc(var(--drawer-inset,0px)*2))]">
                <DrawerTitle className="sr-only">Nova Operação Financeira</DrawerTitle>
                <DrawerDescription className="sr-only">Preencha os passos da operação financeira.</DrawerDescription>
                <div className="flex min-h-0 flex-1 flex-col px-3.5 pb-3 pt-1">{children}</div>
            </DrawerContent>
        </Drawer>
    );
}
