import { revalidatePath } from "next/cache";

import { env } from "@/lib/env";

export async function POST(request: Request) {
  const secret = env("SECRET");
  if (!secret || request.headers.get("x-revalidate-key") !== secret) {
    return new Response(null, { status: 404 });
  }
  revalidatePath("/", "layout");
  revalidatePath("/sitemap.xml");
  revalidatePath("/robots.txt");
  return Response.json({ ok: true });
}
