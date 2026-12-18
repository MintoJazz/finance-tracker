import CardsPage from "../page";
import CreateCardModalPage from "../@modal/(.)create/page";

interface Props {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function CreateCardDirectPage(props: Props) {
    return (
        <>
            <CardsPage searchParams={props.searchParams} />
            <CreateCardModalPage />
        </>
    );
}