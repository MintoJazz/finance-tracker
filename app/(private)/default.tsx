import { notFound } from "next/navigation"

/**
 * O catch-all de `@modal` vale para qualquer endereço, inclusive `/login`. Sem este arquivo, o
 * `next dev` considera essas rotas incompletas e responde 404 às telas públicas.
 */
export default function PrivateDefault() {
  notFound()
}
