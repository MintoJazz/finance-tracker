import { useEffect, type RefObject } from "react"

/**
 * O valor cresce pela direita, e todo dígito do texto entra na conta: digitar no meio de "R$ 0,00" juntaria os zeros
 * à direita do cursor. Por isso o cursor fica sempre no fim, e uma seleção parcial vira a seleção do campo inteiro.
 *
 * Ouve `selectionchange` no documento porque o `onSelect` do React não avisa quando a seleção muda só pelo toque.
 */
export function useCaretAtEnd(ref: RefObject<HTMLInputElement | null>) {
  useEffect(() => {
    function handleSelectionChange() {
      const input = ref.current
      if (!input || document.activeElement !== input) return

      const end = input.value.length
      const { selectionStart, selectionEnd } = input
      if (selectionStart === selectionEnd) {
        if (selectionEnd !== end) input.setSelectionRange(end, end)
      } else if (selectionStart !== 0 || selectionEnd !== end) {
        input.select()
      }
    }

    document.addEventListener("selectionchange", handleSelectionChange)
    return () => document.removeEventListener("selectionchange", handleSelectionChange)
  }, [ref])
}
