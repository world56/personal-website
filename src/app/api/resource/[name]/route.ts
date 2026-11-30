import mime from "mime";
import { join } from "path";
import { Readable } from "stream";
import { DBlocal } from "@/lib/db";
import { createReadStream } from "fs";
import { stat } from "fs/promises";
import { NextResponse } from "next/server";

import type { NextRequest } from "next/server";

interface TypeParams {
  params: Promise<{ name: string }>;
}

const byteRange = (header: string, size: number) => {
  const matched = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!matched || size <= 0) return;
  const startText = matched[1] ?? "";
  const endText = matched[2] ?? "";
  if (!startText && !endText) return;
  const start = startText ? Number(startText) : Math.max(size - Number(endText), 0);
  const end = startText && endText ? Math.min(Number(endText), size - 1) : size - 1;
  if (![start, end].every(Number.isFinite) || start < 0 || start >= size || end < start) return;
  return { start, end };
};

export async function GET(request: NextRequest, { params }: TypeParams) {
  const { name } = await params;
  if (name.includes("config.json")) {
    return new NextResponse("No resources found", { status: 404 });
  }

  try {
    const filePath = join(DBlocal.FOLDER_PATH, name);
    const size = (await stat(filePath)).size;
    const requested = request.headers.get("range");
    const range = requested ? byteRange(requested, size) : undefined;
    if (requested && !range) {
      return new NextResponse(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${size}` },
      });
    }

    const length = range ? range.end - range.start + 1 : size;
    const file = createReadStream(filePath, range);
    const close = () => {
      if (!file.destroyed) file.destroy();
    };
    request.signal.addEventListener("abort", close, { once: true });
    file.once("close", () => request.signal.removeEventListener("abort", close));
    return new NextResponse(Readable.toWeb(file) as ReadableStream, {
      status: range ? 206 : 200,
      headers: {
        "Content-Type": mime.getType(filePath) || "application/octet-stream",
        "Accept-Ranges": "bytes",
        "Cache-Control": "public, max-age=3600",
        "Content-Length": String(length),
        ...(range && { "Content-Range": `bytes ${range.start}-${range.end}/${size}` }),
      },
    });
  } catch {
    return new NextResponse("No resources found", {
      status: 404,
      headers: { "Content-Type": "text/plain" },
    });
  }
}
