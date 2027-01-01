"use client";

import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { WizardOptions, type WizardOption } from "@/components/wizard";
import { APPEARANCE_OPTION } from "@/domain/categories/ui/blocks/category-classification/optional-appearance";
import { RecurrenceDrawerWizard } from "@/domain/recurrences/ui/blocks/recurrence-wizard/drawer";
import { SUBMIT_TEXT } from "../../blocks/steps";
import type { CycleBillModalProps } from "../types";

const OPTIONS: readonly WizardOption[] = [APPEARANCE_OPTION];

export default function CycleBillModalViewMobile({ isOpen, title, description, onClose, onOpenChangeComplete, ...wizard }: CycleBillModalProps) {
    return (
        <Drawer
            open={isOpen}
            onOpenChange={(open) => {
                if (!open) onClose();
            }}
            onOpenChangeComplete={onOpenChangeComplete}
            showSwipeHandle
        >
            <DrawerContent className="data-[swipe-axis=y]:[--drawer-content-max-height:calc(100dvh-calc(var(--drawer-inset,0px)*2))] max-h-[calc(100dvh-calc(var(--drawer-inset,0px)*2))]">
                <DrawerTitle className="sr-only">{title}</DrawerTitle>
                <DrawerDescription className="sr-only">{description}</DrawerDescription>
                <div className="flex flex-col min-h-0 flex-1 px-3.5 pt-1 pb-3">
                    <RecurrenceDrawerWizard {...wizard} onClose={onClose} submitText={SUBMIT_TEXT} footerExtra={<WizardOptions options={OPTIONS} />} />
                </div>
            </DrawerContent>
        </Drawer>
    );
}
