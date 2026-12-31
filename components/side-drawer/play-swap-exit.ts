const DURATION_MS = 300
const CONTENT_FADE_MS = 100

/**
 * O drawer que sai numa troca é desmontado junto com a rota, sem tempo de animar a saída.
 * Uma cópia inerte dele recua e some, atrás do drawer que entra.
 */
export function playSwapExit(popup: HTMLElement, container: HTMLElement) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

  const ghost = popup.cloneNode(true) as HTMLElement
  ghost.inert = true
  ghost.setAttribute("aria-hidden", "true")
  ghost.removeAttribute("role")
  ghost.dataset.slot = "side-drawer-ghost"
  for (const node of [ghost, ...ghost.querySelectorAll("[id]")]) node.removeAttribute("id")

  const isBehind = popup.hasAttribute("data-nested-drawer-open")
  const { translate, scale, opacity } = getComputedStyle(popup)
  // Mesma aparência de quem fica atrás no aninhamento: sem conteúdo, para os textos não se misturarem.
  ghost.setAttribute("data-nested-drawer-open", "")
  container.prepend(ghost)
  if (!isBehind) ghost.firstElementChild?.animate([{ opacity: 1 }, { opacity: 0 }], CONTENT_FADE_MS)

  const animation = ghost.animate(
    [
      { translate, scale, opacity },
      { opacity, offset: 0.4 },
      { translate: "-32px 0", scale: "0.95", opacity: 0 },
    ],
    { duration: DURATION_MS, easing: "ease-out", fill: "forwards" }
  )
  animation.onfinish = () => ghost.remove()
  animation.oncancel = () => ghost.remove()
}
