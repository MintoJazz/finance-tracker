import { notFound, redirect } from "next/navigation";
import { cardHref } from "@/lib/routes";
import { IdParamSchema } from "@/lib/schemas/route-params.schema";

interface Props {
    params: Promise<{ id: string }>;
}

/** Aberto direto, o ajuste de prazos do painel leva ao mesmo ajuste na página do cartão. */
export default async function AdjustCardDeadlinesPanelDirectPage(props: Props) {
    const params = IdParamSchema.safeParse(await props.params);
    if (!params.success) notFound();
    redirect(`${cardHref(params.data.id)}/adjust-deadlines`);
}
