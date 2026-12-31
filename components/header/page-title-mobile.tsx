"use client"

import { useContentTrail } from "./use-content-trail"

/**
 * Nome da tela no celular, onde o cabeçalho só tem botões. Fica na altura deles e sobe com a página.
 * O perfil já mostra o próprio nome: a faixa colorida dele (`ProfileCardBanner`) ocupa este lugar.
 */
export function PageTitleMobile() {
  const label = useContentTrail().at(-1)?.label

  return (
    <div className="flex h-(--app-header-height) items-center pt-[env(safe-area-inset-top,0px)] pr-16 pl-4 group-has-data-[slot=profile-card-banner]/page:hidden md:hidden">
      {label && <h1 className="truncate text-lg font-semibold tracking-tight">{label}</h1>}
    </div>
  )
}
