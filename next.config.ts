import type { NextConfig } from "next"

const allowedDevOrigins = ['100.112.87.104']
if (process.env.TUNNEL_DEV_URL) allowedDevOrigins.push(process.env.TUNNEL_DEV_URL)

const nextConfig: NextConfig = {
    allowedDevOrigins,
    // Gera .next/standalone, o servidor com só o que usa, para a imagem do Dockerfile.
    output: "standalone",
}

export default nextConfig
