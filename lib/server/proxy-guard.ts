import { NextResponse, type NextRequest } from "next/server";
import { decryptToken, SESSION_COOKIE_NAME } from "./jwt";

const PUBLIC_ROUTES = new Set(["/login", "/signup"]);

/**
 * Regra do `proxy.ts`: sem sessão válida só as rotas públicas abrem (o resto vai para `/login`);
 * com sessão, as rotas públicas voltam para `/`. Server Actions e POSTs passam direto.
 */
export async function guardRequest(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;
  const isAction = request.headers.has("next-action") || request.headers.has("x-action") || request.method === "POST";
  if (isAction) return NextResponse.next();

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await decryptToken(token) : null;
  const isPublicRoute = PUBLIC_ROUTES.has(pathname);

  if (!session && !isPublicRoute) {
    const response = NextResponse.redirect(new URL("/login", request.url));
    if (token) response.cookies.delete(SESSION_COOKIE_NAME);
    return response;
  }

  if (session && isPublicRoute) return NextResponse.redirect(new URL("/", request.url));

  const response = NextResponse.next();
  if (token && !session) response.cookies.delete(SESSION_COOKIE_NAME);
  return response;
}
