"use client";

import * as React from "react";
import { AppSidebar } from "@/components/sidebar";
import type { SidebarUserProfile, SwitcherOption } from "@/components/sidebar/types";
import { toast } from "@/components/ui/toast";
import type { UserContextData } from "@/modules/auth/models/user-context.schema";
import { onLogout } from "@/modules/auth/ui/actions/logout.action";
import { getRoleLabel, switchContextAction } from "@/modules/space/ui";
import { runWithFeedback } from "@/lib/result-feedback";

interface UserSidebarProps {
  /** `null` quando o contexto do usuário não carregou: a sidebar usa os valores padrão. */
  userContext: UserContextData | null;
}

/** Liga a sidebar global ao usuário logado: espaços, perfil, troca de espaço e logout. */
export function UserSidebar({ userContext }: UserSidebarProps) {
  const switcherOptions = React.useMemo<SwitcherOption[] | undefined>(
    () =>
      userContext?.contexts.map((ctx) => ({
        id: String(ctx.id),
        title: ctx.name,
        subtitle: getRoleLabel(ctx.role),
      })),
    [userContext?.contexts],
  );

  const userProfile = React.useMemo<SidebarUserProfile | undefined>(() => {
    const profile = userContext?.profile;
    if (!profile) return undefined;
    return {
      name: profile.name,
      subtitle: profile.email,
      avatar: profile.avatarUrl ?? undefined,
      fallback: profile.initials,
    };
  }, [userContext?.profile]);

  // A action revalida o layout inteiro; a tela atualiza sozinha.
  const handleSwitch = React.useCallback(async (option: SwitcherOption) => {
    const outcome = await runWithFeedback(() => switchContextAction(Number(option.id)), {
      successTitle: `Espaço alterado para ${option.title}`,
      errorTitle: "Não foi possível trocar de espaço",
    });
    if (!outcome.ok) toast.add(outcome.feedback);
  }, []);

  return (
    <AppSidebar
      switcherOptions={switcherOptions}
      activeOptionId={userContext ? String(userContext.activeContextId) : undefined}
      userProfile={userProfile}
      onSwitchOption={handleSwitch}
      onLogout={onLogout}
    />
  );
}
