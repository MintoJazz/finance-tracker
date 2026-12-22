"use client";

import { AppSidebar } from "@/components/sidebar";
import { useUserSidebar } from "@/features/user-sidebar/hooks/use-user-sidebar";
import type { UserSidebarViewInput } from "./types";

/** Sidebar do layout privado ligada ao usuário logado. */
export function UserSidebar(input: UserSidebarViewInput) {
    const { switcherOptions, activeOptionId, userProfile, onSwitchOption, onLogout } = useUserSidebar(input);

    return (
        <AppSidebar
            switcherOptions={switcherOptions}
            activeOptionId={activeOptionId}
            userProfile={userProfile}
            onSwitchOption={onSwitchOption}
            onLogout={onLogout}
        />
    );
}
