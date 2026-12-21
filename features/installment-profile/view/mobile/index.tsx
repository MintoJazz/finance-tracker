"use client";

import { useGlobalActions } from "@/components/global-actions";
import { InstallmentParcelsMobile } from "@/features/installment-profile/blocks/parcels/mobile";
import { InstallmentProfileCardBlock } from "@/features/installment-profile/blocks/profile-card";
import { INSTALLMENT_PROFILE_COMMANDS } from "@/features/installment-profile/commands/profile";
import type { InstallmentProfileProps } from "../types";

export default function InstallmentProfileViewMobile({ profile, parcels, commandContext }: InstallmentProfileProps) {
    useGlobalActions(INSTALLMENT_PROFILE_COMMANDS, { context: commandContext });

    return (
        <div className="w-full flex flex-col divide-y divide-border/60 pb-12">
            <InstallmentProfileCardBlock profile={profile} className="rounded-none border-0 shadow-none" />
            <InstallmentParcelsMobile parcels={parcels} />
        </div>
    );
}
