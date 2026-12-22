import type { SidebarUserProfile, SwitcherOption } from "@/components/sidebar/types";
import type { UserContextData } from "@/features/user-sidebar/schemas/user-context.schema";

export interface UserSidebarViewInput {
    /** `null` quando o contexto do usuário não carregou: a sidebar usa os valores padrão. */
    userContext: UserContextData | null;
}

export interface UserSidebarViewProps {
    switcherOptions?: SwitcherOption[];
    activeOptionId?: string;
    userProfile?: SidebarUserProfile;
    onSwitchOption: (option: SwitcherOption) => Promise<void>;
    onLogout: () => Promise<never>;
}
