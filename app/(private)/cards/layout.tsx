import { SideDrawerFrame } from "@/components/side-drawer";
import { INVOICE_AMOUNT_PATHS } from "@/domain/cycles/ui/href";
import { OPERATION_PATHS } from "@/domain/operations/ui/href";

const KEEP_OPEN_PATHS = [...OPERATION_PATHS, ...INVOICE_AMOUNT_PATHS];

interface Props {
    children: React.ReactNode;
    modal: React.ReactNode;
}

export default function Layout({
    children,
    modal,
}: Props) {
    return (
        <SideDrawerFrame drawers={modal} keepOpenPaths={KEEP_OPEN_PATHS}>
            {children}
        </SideDrawerFrame>
    );
}
