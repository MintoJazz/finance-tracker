import { notFound, redirect } from "next/navigation";
import { recurrenceHref } from "@/lib/routes";
import { IdParamSchema } from "@/lib/schemas/route-params.schema";

interface Props {
    params: Promise<{ id: string }>;
}

/** O painel só existe ao lado da lista: aberto direto, leva à página da recorrência. */
export default async function RecurrencePanelDirectPage(props: Props) {
    const params = IdParamSchema.safeParse(await props.params);
    if (!params.success) notFound();
    redirect(recurrenceHref(params.data.id));
}
