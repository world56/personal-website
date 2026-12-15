import { DBlocal } from "@/lib/db";
import { NextResponse } from "next/server";
import { serveResourceFile } from "@/lib/resource";

export async function GET() {
  const favicon = DBlocal.get().favicon?.trim();
  if (!favicon) {
    return new NextResponse(null, { status: 404 });
  }
  return serveResourceFile(favicon, undefined, {
    cacheControl: "public, max-age=86400",
    etag: true,
  });
}
