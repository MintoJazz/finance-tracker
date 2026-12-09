import { redirect } from "next/navigation"
import { AppHeader, HeaderProvider } from "@/components/header"
import {
  GlobalActionsMobile,
  GlobalActionsProvider,
} from "@/components/global-actions"
import {
  SidebarInset,
  SidebarProvider,
} from "@/components/ui/sidebar"
import { SessionHandler } from "@/modules/auth/infra/handlers/session.handler"
import { AuthFactory } from "@/modules/auth/infra/factories/auth.factory"
import type { UserContextData } from "@/modules/auth/models/user-context.schema"
import { UserSidebar } from "@/modules/auth/ui/components/user-sidebar"
import { OPERATION_GLOBAL_ACTIONS } from "@/modules/operations/ui/global-actions"

export default async function PrivateLayout({
  children,
  modal,
}: {
  children: React.ReactNode
  modal: React.ReactNode
}) {
  const session = await SessionHandler.getSession()
  if (!session) redirect("/login")

  // Falha aqui degrada só a sidebar (valores padrão), sem derrubar a página (DIR-UX-005).
  const userContextResult = await AuthFactory.makeGetUserContext().execute({
    partyId: session.partyId,
    contextId: session.contextId,
  })
  let userContext: UserContextData | null = null
  if (userContextResult.success) {
    userContext = userContextResult.data
  } else {
    console.error("[PrivateLayout] Falha ao carregar contexto do usuário:", userContextResult.error)
  }

  return (
    <SidebarProvider>
      <UserSidebar userContext={userContext} />
      <SidebarInset>
        <HeaderProvider>
          <GlobalActionsProvider defaultActions={OPERATION_GLOBAL_ACTIONS}>
            <AppHeader />
            <div className="flex-1 pb-[calc(6rem+env(safe-area-inset-bottom,0px))] md:pb-0">
              {children}
            </div>
            <GlobalActionsMobile />
            {modal}
          </GlobalActionsProvider>
        </HeaderProvider>
      </SidebarInset>
    </SidebarProvider>
  )
}
