"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo } from "react";
import type { SidebarUserProfile, SwitcherOption } from "@/components/sidebar/types";
import { toast } from "@/components/ui/toast";
import { getRoleLabel } from "@/domain/space/ui/themes/role.theme";
import { logoutAction } from "@/features/logout/actions/logout.action";
import type { UserSidebarViewInput, UserSidebarViewProps } from "@/features/user-sidebar/view/types";
import { switchSpaceAction } from "@/features/switch-space/actions/switch-space.action";
import { runWithFeedback } from "@/lib/result-feedback";

/** Liga a sidebar global ao usuário logado: espaços, perfil, troca de espaço e logout. */
export function useUserSidebar({ userContext }: UserSidebarViewInput): UserSidebarViewProps {
    const router = useRouter();

    const switcherOptions = useMemo<SwitcherOption[] | undefined>(
        () =>
            userContext?.contexts.map((ctx) => ({
                id: String(ctx.id),
                title: ctx.name,
                subtitle: getRoleLabel(ctx.role),
            })),
        [userContext?.contexts],
    );

    const userProfile = useMemo<SidebarUserProfile | undefined>(() => {
        const profile = userContext?.profile;
        if (!profile) return undefined;
        return {
            name: profile.name,
            subtitle: profile.email,
            avatar: profile.avatarUrl ?? undefined,
            fallback: profile.initials,
        };
    }, [userContext?.profile]);

    // A tela aberta pode não existir no outro espaço: a troca sempre termina na tela inicial.
    const onSwitchOption = useCallback(async (option: SwitcherOption) => {
        const outcome = await runWithFeedback(() => switchSpaceAction({ targetContextId: Number(option.id) }), {
            successTitle: `Espaço alterado para ${option.title}`,
            errorTitle: "Não foi possível trocar de espaço",
        });
        toast.add(outcome.feedback);
        if (outcome.ok) router.replace("/");
    }, [router]);

    return {
        switcherOptions,
        activeOptionId: userContext ? String(userContext.activeContextId) : undefined,
        userProfile,
        onSwitchOption,
        onLogout: logoutAction,
    };
}
