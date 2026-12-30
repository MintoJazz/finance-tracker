import type { MetadataRoute } from "next"

/**
 * Torna o app instalável (PWA). Sem service worker de propósito: não há cache offline,
 * então o app instalado sempre mostra a versão atual do servidor.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "FinanceTracker",
    short_name: "FinanceTracker",
    description: "Controle de carteiras, cartões e planejamento financeiro.",
    lang: "pt-BR",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  }
}
