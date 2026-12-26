import Link from "next/link";
import { operationHref } from "@/domain/operations/ui/href";

interface Props {
    children: React.ReactNode;
    modal: React.ReactNode;
}

export default function Layout({
    children,
    modal,
}: Props) {
    return (
        <>
            {children}
            {modal}
            {/* TEMPORÁRIO (prova de `operations`, branch refat/operations-proof): remover com a prova. */}
            <Link
                href={operationHref({ nature: "PAY" }, "/operations-proof/new")}
                className="fixed bottom-4 left-4 z-40 rounded-full border border-dashed border-primary bg-background/90 px-3 py-1.5 text-xs font-medium text-primary shadow-xs"
            >
                Prova: nova operação
            </Link>
        </>
    );
}