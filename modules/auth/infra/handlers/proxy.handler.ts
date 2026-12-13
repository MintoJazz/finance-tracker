import { NextRequest, NextResponse } from 'next/server'
import { decryptToken } from '@/lib/server/jwt'
import { SESSION_COOKIE_NAME } from '@/lib/server/session'

const ROTAS_PUBLICAS = new Set(['/login', '/signup'])
const NOME_DO_COOKIE = SESSION_COOKIE_NAME

export class AuthMiddlewareGuard {
    static async handle(request: NextRequest): Promise<NextResponse> {
        const { pathname } = request.nextUrl
        const isAction = request.headers.has('next-action') || request.headers.has('x-action') || request.method === 'POST'

        if (isAction) return NextResponse.next()

        const token = request.cookies.get(NOME_DO_COOKIE)?.value
        const session = token ? await decryptToken(token) : null
        const ehRotaPublica = ROTAS_PUBLICAS.has(pathname)

        if (!session && !ehRotaPublica) {
            const response = NextResponse.redirect(new URL('/login', request.url))
            if (token) response.cookies.delete(NOME_DO_COOKIE)
            return response
        }

        if (session && ehRotaPublica) return NextResponse.redirect(new URL('/', request.url))

        const response = NextResponse.next()
        if (token && !session) response.cookies.delete(NOME_DO_COOKIE)
        return response
    }
}