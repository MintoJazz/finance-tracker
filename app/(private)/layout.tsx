import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { DesktopShellProvider, ShellGroup } from "@/components/desktop-shell"
import { MENU_COOKIE_NAME, readMenuPreference } from "@/components/desktop-shell/menu-cookie"
import { AppHeader, HeaderProvider, PageTitleMobile } from "@/components/header"
import {
  GlobalActionsMobile,
  GlobalActionsProvider,
} from "@/components/global-actions"
import { SideDrawerHost } from "@/components/side-drawer"
import { SidebarInset } from "@/components/ui/sidebar"
import { getUserContext } from "@/features/user-sidebar/factory"
import type { UserContextData } from "@/features/user-sidebar/schemas/user-context.schema"
import { UserSidebar } from "@/features/user-sidebar/view"
import { getSession } from "@/lib/server/session"
import { headerRoutes } from "./header-routes"
import { OPERATION_GLOBAL_ACTIONS } from "@/features/record-operation/commands/global-actions"

export default async function PrivateLayout({
  children,
  modal,
}: {
  children: React.ReactNode
  modal: React.ReactNode
}) {
  const session = await getSession()
  if (!session) redirect("/login")

  // Falha aqui degrada só a sidebar (valores padrão), sem derrubar a página (DIR-UX-005).
  const userContextResult = await getUserContext(session)
  let userContext: UserContextData | null = null
  if (userContextResult.success) {
    userContext = userContextResult.data
  } else {
    console.error("[PrivateLayout] Falha ao carregar contexto do usuário:", userContextResult.error)
  }

  const isMenuOpen = readMenuPreference((await cookies()).get(MENU_COOKIE_NAME)?.value)

  return (
    <DesktopShellProvider defaultMenuOpen={isMenuOpen}>
      <HeaderProvider routes={headerRoutes}>
        <GlobalActionsProvider defaultActions={OPERATION_GLOBAL_ACTIONS}>
          <AppHeader />
          <ShellGroup>
            <UserSidebar userContext={userContext} />
            <SidebarInset className="min-w-0">
              <SideDrawerHost>
                <div className="group/page flex-1 pb-[calc(6rem+env(safe-area-inset-bottom,0px))] md:pb-0">
                  <PageTitleMobile />
                  {children}
                </div>
                <GlobalActionsMobile />
                {modal}
              </SideDrawerHost>
            </SidebarInset>
          </ShellGroup>
        </GlobalActionsProvider>
      </HeaderProvider>
    </DesktopShellProvider>
  )
}
