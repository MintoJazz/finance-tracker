import { NextResponse } from "next/server";
import { cleanupStaleUploads } from "@/features/cleanup-stale-uploads/factory";
import { isCronAuthorized } from "@/lib/server/cron-auth";

export async function POST(request: Request) {
  if (!isCronAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const result = await cleanupStaleUploads();

  if (!result.success) {
    return NextResponse.json({ error: result.error }, { status: 500 });
  }

  return NextResponse.json(result.data, { status: 200 });
}

export async function GET(request: Request) {
  return POST(request);
}
