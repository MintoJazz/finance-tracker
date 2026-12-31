import { notFound, redirect } from "next/navigation";
import { recurrenceHref } from "@/lib/routes";
import { IdParamSchema } from "@/lib/schemas/route-params.schema";

interface Props {
    params: Promise<{ id: string }>;
}

/** Aberto direto, o ajuste de prazos do painel leva ao mesmo ajuste na página da recorrência. */
export default async function AdjustRecurrenceDeadlinesPanelDirectPage(props: Props) {
    const params = IdParamSchema.safeParse(await props.params);
    if (!params.success) notFound();
    redirect(`${recurrenceHref(params.data.id)}/adjust-deadlines`);
}
