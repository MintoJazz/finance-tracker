import { notFound, redirect } from "next/navigation";
import { installmentHref } from "@/lib/routes";
import { IdParamSchema } from "@/lib/schemas/route-params.schema";

interface Props {
    params: Promise<{ id: string }>;
}

/** Aberta direto, o ajuste de vencimento do painel leva à mesma ação na página do parcelamento. */
export default async function AdjustInstallmentDeadlinesPanelDirectPage(props: Props) {
    const params = IdParamSchema.safeParse(await props.params);
    if (!params.success) notFound();
    redirect(`${installmentHref(params.data.id)}/adjust-deadlines`);
}
