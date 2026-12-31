"use client"

import Link from "next/link"
import { ChevronLeft, PanelLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useSidebar } from "@/components/ui/sidebar"
import { useContentTrail } from "./use-content-trail"

const FLOATING_BUTTON_CLASS =
  "pointer-events-auto size-11 rounded-full border-border bg-popover shadow-sm hover:bg-muted aria-expanded:bg-muted dark:bg-popover dark:hover:bg-muted [&_svg:not([class*='size-'])]:size-5"

/** Só botões, soltos sobre a tela: voltar, quando há para onde, e o menu. O nome da tela é `PageTitleMobile`. */
export function HeaderMobile() {
  const parent = useContentTrail().at(-2)
  const { openMobile, setOpenMobile } = useSidebar()

  return (
    <div className="relative flex h-full items-center justify-between px-3 pt-[env(safe-area-inset-top,0px)] md:hidden">
      {parent && (
        <Button
          variant="outline"
          size="icon"
          className={FLOATING_BUTTON_CLASS}
          render={<Link href={parent.href} />}
          nativeButton={false}
          aria-label={`Voltar para ${parent.label || "a página anterior"}`}
        >
          <ChevronLeft />
        </Button>
      )}
      <Button
        data-slot="menu-toggle"
        variant="outline"
        size="icon"
        className={`ml-auto ${FLOATING_BUTTON_CLASS}`}
        aria-label="Menu"
        aria-haspopup="dialog"
        aria-expanded={openMobile}
        onClick={() => setOpenMobile(true)}
      >
        <PanelLeft />
      </Button>
    </div>
  )
}
