import { serveResourceFile } from "@/lib/resource";

import type { NextRequest } from "next/server";

interface TypeParams {
  params: Promise<{ name: string }>;
}

export async function GET(request: NextRequest, { params }: TypeParams) {
  const { name } = await params;
  return serveResourceFile(name, request, {
    etag: true,
    cacheControl: "public, max-age=86400",
  });
}
