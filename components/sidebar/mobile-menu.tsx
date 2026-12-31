"use client"

import * as React from "react"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { useSidebar } from "@/components/ui/sidebar"

/** Menu do celular: o painel do desktop, solto da borda e do lado do botão que o abre. */
export function MobileMenu({ children }: { children: React.ReactNode }) {
  const { openMobile, setOpenMobile } = useSidebar()

  return (
    <Sheet open={openMobile} onOpenChange={setOpenMobile}>
      <SheetContent
        side="right"
        showCloseButton={false}
        className="gap-0 overflow-hidden rounded-[min(var(--radius-4xl),24px)] border bg-card text-card-foreground data-[side=right]:inset-y-auto data-[side=right]:top-[calc(0.5rem+env(safe-area-inset-top,0px))] data-[side=right]:right-2 data-[side=right]:bottom-[calc(0.5rem+env(safe-area-inset-bottom,0px))] data-[side=right]:h-auto data-[side=right]:w-[min(18rem,84%)] data-[side=right]:data-ending-style:translate-x-full data-[side=right]:data-starting-style:translate-x-full motion-reduce:transition-none"
      >
        <SheetTitle className="sr-only">Menu</SheetTitle>
        <SheetDescription className="sr-only">Espaço, telas e conta.</SheetDescription>
        {children}
      </SheetContent>
    </Sheet>
  )
}
