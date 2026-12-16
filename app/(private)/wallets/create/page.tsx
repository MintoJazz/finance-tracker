import CreateWalletModalPage from "../@modal/(.)create/page";
import WalletsPage from "../page";

interface Props {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function CreateWalletDirectPage(props: Props) {
    return (
        <>
            <WalletsPage searchParams={props.searchParams} />
            <CreateWalletModalPage />
        </>
    );
}
