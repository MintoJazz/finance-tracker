import { SideDrawerFrame } from "@/components/side-drawer";
import { OPERATION_PATHS } from "@/domain/operations/ui/href";

interface Props {
    children: React.ReactNode;
    modal: React.ReactNode;
}

export default function Layout({
    children,
    modal,
}: Props) {
    return (
        <SideDrawerFrame drawers={modal} keepOpenPaths={OPERATION_PATHS}>
            {children}
        </SideDrawerFrame>
    );
}
