import type { NextRequest } from 'next/server'
import { guardRequest } from './lib/server/proxy-guard'

export async function proxy(request: NextRequest) {
    return guardRequest(request)
}

export const config = {
    matcher: ['/((?!api|_next/static|_next/image|favicon.ico|manifest.webmanifest|icons/|apple-icon).*)'],
}
