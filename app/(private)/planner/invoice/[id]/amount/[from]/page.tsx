import InvoiceAmountModalPage from "@/app/(private)/@modal/(.)planner/invoice/[id]/amount/[from]/page";
import PlannerPage from "../../../../page";

interface Props {
    params: Promise<{ id: string; from: string }>;
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function InvoiceAmountDirectPage(props: Props) {
    return (
        <>
            <PlannerPage searchParams={props.searchParams} />
            <InvoiceAmountModalPage params={props.params} />
        </>
    );
}
