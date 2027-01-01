import { SideDrawerFrame } from "@/components/side-drawer";
import { OPERATION_PATHS } from "@/domain/operations/ui/href";

/** O planner não tem rotas de drawer: simulação, ciclo e recorrências abrem pelo estado da tela. */
export default function PlannerLayout({ children }: { children: React.ReactNode }) {
    return <SideDrawerFrame keepOpenPaths={OPERATION_PATHS}>{children}</SideDrawerFrame>;
}
