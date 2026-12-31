import { SideDrawerFrame } from "@/components/side-drawer";

interface Props {
    children: React.ReactNode;
    modal: React.ReactNode;
}

/** As operações abrem em janela, por cima da tela e dos drawers. */
const KEEP_OPEN_PATHS = ["/operations"];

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
