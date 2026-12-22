/**
 * Fachada pública da UI de `space` (`DEC-001`, `DIR-FE-020`).
 * Outros módulos importam daqui, nunca de subpastas de `modules/space/ui/`.
 */
export { switchContextAction } from "./actions/switch-context.action";
export { getRoleLabel } from "@/domain/space/ui/themes/role.theme";
