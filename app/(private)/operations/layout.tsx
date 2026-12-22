import { redirect } from "next/navigation"
import { getSession } from "@/lib/server/session"

interface OperationsLayoutProps {
  children: React.ReactNode
}

export default async function OperationsLayout({
  children,
}: OperationsLayoutProps) {
  const session = await getSession()
  if (!session) redirect("/login")

  return <>{children}</>
}

