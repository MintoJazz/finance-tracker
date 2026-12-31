import { SideDrawerFrame } from "@/components/side-drawer";

/** O planner não tem rotas de drawer: simulação, ciclo e recorrências abrem pelo estado da tela. */
export default function PlannerLayout({ children }: { children: React.ReactNode }) {
    return <SideDrawerFrame>{children}</SideDrawerFrame>;
}
