"use server";

import { redirect } from "next/navigation";
import { destroySession } from "@/lib/server/session";

/** Encerra a sessão e volta para o login. */
export async function logoutAction(): Promise<never> {
    await destroySession();
    redirect("/login");
}
