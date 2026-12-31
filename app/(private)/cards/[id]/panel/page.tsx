import { notFound, redirect } from "next/navigation";
import { cardHref } from "@/lib/routes";
import { IdParamSchema } from "@/lib/schemas/route-params.schema";

interface Props {
    params: Promise<{ id: string }>;
}

/** O painel só existe ao lado da lista: aberto direto, leva à página do cartão. */
export default async function CardPanelDirectPage(props: Props) {
    const params = IdParamSchema.safeParse(await props.params);
    if (!params.success) notFound();
    redirect(cardHref(params.data.id));
}
