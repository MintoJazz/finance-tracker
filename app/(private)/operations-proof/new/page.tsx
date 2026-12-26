import NewOperationProofModalPage from "@/app/(private)/@modal/(.)operations-proof/new/page";

interface Props {
    searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

/** Acesso direto (ou recarga) da rota de prova: abre a mesma tela por cima da lista de carteiras. */
export default async function OperationProofDirectPage(props: Props) {
    return (
        <>
            <NewOperationProofModalPage searchParams={props.searchParams} />
        </>
    );
}
