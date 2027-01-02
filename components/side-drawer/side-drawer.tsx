"use client"

import * as React from "react"
import { Drawer as DrawerPrimitive } from "@base-ui/react/drawer"
import { X } from "lucide-react"
import { useDesktopShell } from "@/components/desktop-shell"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { SideDrawerFrameContext } from "./context"
import { playSwapExit } from "./play-swap-exit"

interface SideDrawerProps {
  isOpen: boolean
  onClose: () => void
  onOpenChangeComplete?: (open: boolean) => void
  title: string
  description?: string
  /** Há alterações não salvas: fechar ou sair pergunta antes. */
  hasUnsavedChanges?: boolean
  /** É uma parte do formulário do drawer de trás: fecha sem perguntar, porque aquele continua aberto. */
  belongsToForm?: boolean
  /** O conteúdo cuida das próprias margens, para listas de ponta a ponta. */
  flush?: boolean
  /** Rodapé fixo, abaixo do conteúdo que rola. */
  footer?: React.ReactNode
  /** Conteúdo. Um `SideDrawer` aqui dentro abre aninhado, na frente deste. */
  children: React.ReactNode
}

const OTHER_POPUPS = "[role=menu],[role=listbox],[role=dialog],[role=alertdialog]"

/** O campo marcado com `data-initial-focus` ou, sem ele, o primeiro. */
const firstField = (popup: HTMLElement | null) =>
  popup?.querySelector<HTMLElement>("[data-initial-focus]") ?? popup?.querySelector<HTMLElement>("input, textarea")

/** Escape dentro de um menu ou diálogo fecha só ele, não o drawer. */
function isFromAnotherPopup(event: Event, popup: HTMLElement | null) {
  const owner = event.target instanceof Element ? event.target.closest(OTHER_POPUPS) : null
  return owner !== null && owner !== popup
}

/** Drawer lateral não modal: a tela ao lado continua em uso. Precisa de uma `SideDrawerFrame` acima. */
export function SideDrawer({
  isOpen,
  onClose,
  onOpenChangeComplete,
  title,
  description,
  hasUnsavedChanges = false,
  belongsToForm = false,
  flush = false,
  footer,
  children,
}: SideDrawerProps) {
  const frame = React.useContext(SideDrawerFrameContext)
  if (!frame) throw new Error("SideDrawer deve ser usado dentro de uma SideDrawerFrame.")
  const { container, registerUnsaved, guard, isCovered, cover } = frame
  const popupRef = React.useRef<HTMLDivElement>(null)

  const { registerDrawer } = useDesktopShell()
  // Antes de o foco voltar ao drawer de trás, que não o recebe enquanto está coberto.
  React.useLayoutEffect(() => (isOpen ? cover?.() : undefined), [isOpen, cover])

  const close = () => (belongsToForm ? onClose() : guard(onClose))
  const requestClose = React.useEffectEvent(close)
  React.useEffect(() => (isOpen ? registerDrawer(() => requestClose()) : undefined), [isOpen, registerDrawer])

  // Desmontar ainda aberto é ser trocado por outra rota; ao fechar, a saída já animou antes.
  const playExit = React.useEffectEvent(() => {
    if (isOpen && container && popupRef.current) playSwapExit(popupRef.current, container)
  })
  React.useLayoutEffect(() => () => playExit(), [])

  const isUnsaved = isOpen && hasUnsavedChanges
  React.useEffect(() => (isUnsaved ? registerUnsaved() : undefined), [isUnsaved, registerUnsaved])

  if (!container) return null

  return (
    <DrawerPrimitive.Root
      open={isOpen}
      modal={false}
      disablePointerDismissal
      swipeDirection="right"
      onOpenChange={(open, details) => {
        if (open || isCovered) return
        if (details.reason === "escape-key" && isFromAnotherPopup(details.event, popupRef.current)) return
        close()
      }}
      onOpenChangeComplete={onOpenChangeComplete}
    >
      <DrawerPrimitive.Portal container={container}>
        <DrawerPrimitive.Viewport className="contents">
          <DrawerPrimitive.Popup
            ref={popupRef}
            data-slot="side-drawer"
            data-covered={isCovered || undefined}
            inert={isCovered}
            initialFocus={() => firstField(popupRef.current) ?? popupRef.current}
            className={cn(
              "group/side-drawer fixed inset-2 z-50 flex flex-col overflow-hidden rounded-xl border bg-card text-sm text-card-foreground shadow-lg outline-none",
              "md:top-[calc(var(--app-header-height)+0.5rem)] md:left-auto md:z-auto md:w-[372px] min-[76rem]:absolute min-[76rem]:top-2 min-[76rem]:shadow-none",
              "origin-right translate-x-[calc(var(--drawers-ahead)*-14px-var(--drawers-ahead)*5%)] scale-[calc(1-var(--drawers-ahead)*0.05)] transition-[translate,scale,opacity] duration-300 ease-out motion-reduce:transition-none",
              "data-ending-style:translate-x-10 data-ending-style:opacity-0 starting:translate-x-10 starting:opacity-0",
              "[--drawers-ahead:var(--nested-drawers)] data-covered:[--drawers-ahead:calc(var(--nested-drawers)+1)]",
              "data-covered:bg-muted data-nested-drawer-open:bg-muted",
              cover && "md:z-10"
            )}
          >
            <DrawerPrimitive.Content className="flex min-h-0 flex-1 flex-col transition-opacity duration-200 group-data-covered/side-drawer:opacity-0 group-data-nested-drawer-open/side-drawer:opacity-0">
              <header className="flex shrink-0 items-start gap-2 border-b py-3 pr-2 pl-4">
                <div className="min-w-0 flex-1 py-1">
                  <DrawerPrimitive.Title className="truncate text-sm font-semibold">{title}</DrawerPrimitive.Title>
                  {description && (
                    <DrawerPrimitive.Description className="mt-0.5 text-xs text-muted-foreground">
                      {description}
                    </DrawerPrimitive.Description>
                  )}
                </div>
                <DrawerPrimitive.Close render={<Button variant="ghost" size="icon-sm" aria-label={`Fechar ${title}`} />}>
                  <X className="size-4" />
                </DrawerPrimitive.Close>
              </header>
              <div
                className={cn(
                  "flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain",
                  flush ? "[--row-px:1rem]" : "gap-3 p-4"
                )}
              >
                {children}
              </div>
              {footer && (
                <footer className="flex min-h-12 shrink-0 items-center justify-between gap-2 border-t bg-muted/20 px-4 text-xs text-muted-foreground">
                  {footer}
                </footer>
              )}
            </DrawerPrimitive.Content>
          </DrawerPrimitive.Popup>
        </DrawerPrimitive.Viewport>
      </DrawerPrimitive.Portal>
    </DrawerPrimitive.Root>
  )
}
