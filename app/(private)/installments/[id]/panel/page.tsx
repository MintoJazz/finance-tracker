import { notFound, redirect } from "next/navigation";
import { installmentHref } from "@/lib/routes";
import { IdParamSchema } from "@/lib/schemas/route-params.schema";

interface Props {
    params: Promise<{ id: string }>;
}

/** O painel só existe ao lado da lista: aberto direto, leva à página do parcelamento. */
export default async function InstallmentPanelDirectPage(props: Props) {
    const params = IdParamSchema.safeParse(await props.params);
    if (!params.success) notFound();
    redirect(installmentHref(params.data.id));
}
