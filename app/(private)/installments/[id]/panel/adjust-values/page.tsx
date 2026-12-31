import { notFound, redirect } from "next/navigation";
import { installmentHref } from "@/lib/routes";
import { IdParamSchema } from "@/lib/schemas/route-params.schema";

interface Props {
    params: Promise<{ id: string }>;
}

/** Aberta direto, o ajuste de valores do painel leva à mesma ação na página do parcelamento. */
export default async function AdjustInstallmentValuesPanelDirectPage(props: Props) {
    const params = IdParamSchema.safeParse(await props.params);
    if (!params.success) notFound();
    redirect(`${installmentHref(params.data.id)}/adjust-values`);
}
