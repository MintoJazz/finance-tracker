import { redirect } from "next/navigation"
import { SideDrawerFrame } from "@/components/side-drawer"
import { OPERATION_PATHS } from "@/domain/operations/ui/href"
import { getSession } from "@/lib/server/session"

interface OperationsLayoutProps {
  children: React.ReactNode
}

export default async function OperationsLayout({
  children,
}: OperationsLayoutProps) {
  const session = await getSession()
  if (!session) redirect("/login")

  return <SideDrawerFrame keepOpenPaths={OPERATION_PATHS}>{children}</SideDrawerFrame>
}

