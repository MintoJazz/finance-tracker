import CycleBillModalPage from "@/app/(private)/@modal/(.)planner/recurrence/[id]/bill/[from]/page";
import PlannerPage from "../../../../page";

interface Props {
    params: Promise<{ id: string; from: string }>;
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function CycleBillDirectPage(props: Props) {
    return (
        <>
            <PlannerPage searchParams={props.searchParams} />
            <CycleBillModalPage params={props.params} />
        </>
    );
}
