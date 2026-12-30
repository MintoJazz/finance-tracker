/** `true` na própria tela do link e nas rotas filhas dela (`/items/7` marca `/items`). */
export function isCurrentPath(pathname: string, url?: string): boolean {
  if (!url?.startsWith("/")) return false
  return pathname === url || pathname.startsWith(`${url}/`)
}
