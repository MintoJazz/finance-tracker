"use client";

import { useGlobalActions } from "@/components/global-actions";
import { InstallmentParcelsDesktop } from "@/features/installment-profile/blocks/parcels/desktop";
import { InstallmentProfileCardBlock } from "@/features/installment-profile/blocks/profile-card";
import { INSTALLMENT_PROFILE_COMMANDS } from "@/features/installment-profile/commands/profile";
import type { InstallmentProfileProps } from "../types";

export default function InstallmentProfileViewDesktop({ profile, parcels, commandContext }: InstallmentProfileProps) {
    useGlobalActions(INSTALLMENT_PROFILE_COMMANDS, { context: commandContext });

    return (
        <div className="w-full max-w-5xl lg:max-w-6xl mx-auto flex flex-col gap-5 p-4 md:p-6 lg:p-8 lg:py-2 min-w-0">
            <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_290px] xl:grid-cols-[minmax(0,1fr)_310px] items-start gap-6 w-full min-w-0">
                <main className="min-w-0 w-full flex flex-col gap-3.5">
                    <InstallmentParcelsDesktop parcels={parcels} />
                </main>

                <aside className="w-full lg:sticky lg:top-20 min-w-0">
                    <InstallmentProfileCardBlock profile={profile} />
                </aside>
            </div>
        </div>
    );
}
