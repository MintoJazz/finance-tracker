import type { NextConfig } from "next"

const allowedDevOrigins = ['100.112.87.104']
if (process.env.TUNNEL_DEV_URL) allowedDevOrigins.push(process.env.TUNNEL_DEV_URL)

const nextConfig: NextConfig = {
    allowedDevOrigins
}

export default nextConfig
