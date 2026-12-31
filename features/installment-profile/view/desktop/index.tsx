"use client";

import { useGlobalActions } from "@/components/global-actions";
import { InstallmentParcelsDesktop } from "@/features/installment-profile/blocks/parcels/desktop";
import { InstallmentProfileHeader } from "@/features/installment-profile/blocks/profile-header/desktop";
import { INSTALLMENT_PROFILE_COMMANDS } from "@/features/installment-profile/commands/profile";
import type { InstallmentProfileProps } from "../types";

export default function InstallmentProfileViewDesktop({ profile, parcels, commandContext }: InstallmentProfileProps) {
    useGlobalActions(INSTALLMENT_PROFILE_COMMANDS, { context: commandContext });

    return (
        <div className="mx-auto flex w-full max-w-[816px] min-w-0 flex-col gap-5 px-6 py-4">
            <InstallmentProfileHeader profile={profile} />
            <InstallmentParcelsDesktop parcels={parcels} />
        </div>
    );
}
