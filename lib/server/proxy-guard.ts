import { NextResponse, type NextRequest } from "next/server";
import { decryptToken, SESSION_COOKIE_NAME } from "./jwt";
import { getSessionVersion } from "./session-version";

const PUBLIC_ROUTES = new Set(["/login", "/signup", "/reset-password"]);

/**
 * Regra do `proxy.ts`: sem sessão válida só as rotas públicas abrem (o resto vai para `/login`);
 * com sessão, as rotas públicas voltam para `/`. Server Actions e POSTs passam direto.
 *
 * Nas rotas privadas basta a assinatura: quem confere se a sessão foi derrubada é o `getSession` da
 * página, que manda para `/login`. Aqui a conferência é só nas públicas; sem ela, o cookie derrubado
 * faria as duas telas se redirecionarem sem fim.
 */
export async function guardRequest(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;
  const isAction = request.headers.has("next-action") || request.headers.has("x-action") || request.method === "POST";
  if (isAction) return NextResponse.next();

  const cookie = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const token = cookie ? await decryptToken(cookie) : null;

  if (!PUBLIC_ROUTES.has(pathname)) {
    if (token) return NextResponse.next();
    const response = NextResponse.redirect(new URL("/login", request.url));
    if (cookie) response.cookies.delete(SESSION_COOKIE_NAME);
    return response;
  }

  if (token && (await getSessionVersion(token.partyId)) === token.version) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  const response = NextResponse.next();
  if (cookie) response.cookies.delete(SESSION_COOKIE_NAME);
  return response;
}
