import EditOneTimeModalPage from "@/app/(private)/@modal/(.)planner/one-time/[id]/edit/page";
import PlannerPage from "../../../page";

interface Props {
    params: Promise<{ id: string }>;
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function EditOneTimeDirectPage(props: Props) {
    return (
        <>
            <PlannerPage searchParams={props.searchParams} />
            <EditOneTimeModalPage params={props.params} />
        </>
    );
}
