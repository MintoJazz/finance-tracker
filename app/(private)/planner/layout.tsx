import { SideDrawerFrame } from "@/components/side-drawer";
import { CYCLE_BILL_PATHS, INVOICE_AMOUNT_PATHS } from "@/domain/cycles/ui/href";
import { OPERATION_PATHS } from "@/domain/operations/ui/href";

const KEEP_OPEN_PATHS = [...OPERATION_PATHS, ...CYCLE_BILL_PATHS, ...INVOICE_AMOUNT_PATHS];

/** O planner não tem rotas de drawer: simulação, ciclo e recorrências abrem pelo estado da tela. */
export default function PlannerLayout({ children }: { children: React.ReactNode }) {
    return <SideDrawerFrame keepOpenPaths={KEEP_OPEN_PATHS}>{children}</SideDrawerFrame>;
}
