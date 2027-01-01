"use client";

import { SideDrawerOverlay } from "@/components/side-drawer";
import { WizardSideDrawer } from "@/components/wizard";
import { SUBMIT_TEXT } from "../../blocks/steps";
import type { CycleBillModalProps } from "../types";

/** Num drawer por cima do ciclo aberto, como a operação. */
export default function CycleBillModalViewDesktop(props: CycleBillModalProps) {
    return (
        <SideDrawerOverlay>
            <WizardSideDrawer {...props} pruneInactive={false} submitText={SUBMIT_TEXT} />
        </SideDrawerOverlay>
    );
}
