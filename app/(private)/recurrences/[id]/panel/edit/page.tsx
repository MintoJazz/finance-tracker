import { notFound, redirect } from "next/navigation";
import { recurrenceHref } from "@/lib/routes";
import { IdParamSchema } from "@/lib/schemas/route-params.schema";

interface Props {
    params: Promise<{ id: string }>;
}

/** Aberta direto, a edição do painel leva à edição na página da recorrência. */
export default async function EditRecurrencePanelDirectPage(props: Props) {
    const params = IdParamSchema.safeParse(await props.params);
    if (!params.success) notFound();
    redirect(`${recurrenceHref(params.data.id)}/edit`);
}
