import { cn } from "@/lib/utils"

/** Largura do grupo: conteúdo (816px) mais o menu e o drawer, quando abertos ao lado dele. */
export const SHELL_GROUP_CLASS =
  "mx-auto w-full md:max-w-[calc(816px+var(--shell-menu)+var(--shell-drawer))] md:transition-[max-width,padding] md:duration-300 md:ease-out motion-reduce:transition-none"

/** Menu, conteúdo e drawer, centralizados juntos na janela. */
export function ShellGroup({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="shell-group" className={cn(SHELL_GROUP_CLASS, "flex flex-1", className)} {...props} />
}
