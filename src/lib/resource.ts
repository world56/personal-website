import mime from "mime";
import { Readable } from "stream";
import { DBlocal } from "@/lib/db";
import { stat } from "fs/promises";
import { createReadStream } from "fs";
import { NextResponse } from "next/server";
import { basename, join, resolve } from "path";

import type { NextRequest } from "next/server";

export function resolveResourcePath(name: string): string | null {
  const raw = name?.trim();
  if (!raw) return null;
  const file = basename(raw);
  if (!file || file !== raw || file === "config.json") return null;
  const root = resolve(DBlocal.FOLDER_PATH);
  const filePath = resolve(root, file);
  if (filePath !== join(root, file)) return null;
  return filePath;
}

const byteRange = (header: string, size: number) => {
  const matched = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!matched || size <= 0) return;
  const startText = matched[1] ?? "";
  const endText = matched[2] ?? "";
  if (!startText && !endText) return;
  const start = startText
    ? Number(startText)
    : Math.max(size - Number(endText), 0);
  const end =
    startText && endText
      ? Math.min(Number(endText), size - 1)
      : size - 1;
  if (
    ![start, end].every(Number.isFinite) ||
    start < 0 ||
    start >= size ||
    end < start
  ) {
    return;
  }
  return { start, end };
};

export async function serveResourceFile(
  name: string,
  request?: NextRequest,
  options?: { cacheControl?: string; etag?: boolean },
) {
  const filePath = resolveResourcePath(name);
  if (!filePath) {
    return new NextResponse("No resources found", {
      status: 404,
      headers: { "Content-Type": "text/plain" },
    });
  }

  try {
    const size = (await stat(filePath)).size;
    const requested = request?.headers.get("range") ?? null;
    const range = requested ? byteRange(requested, size) : undefined;
    if (requested && !range) {
      return new NextResponse(null, {
        status: 416,
        headers: { "Content-Range": `bytes */${size}` },
      });
    }

    const length = range ? range.end - range.start + 1 : size;
    const file = createReadStream(filePath, range);
    if (request) {
      const close = () => {
        if (!file.destroyed) file.destroy();
      };
      request.signal.addEventListener("abort", close, { once: true });
      file.once("close", () =>
        request.signal.removeEventListener("abort", close),
      );
    }

    const fileName = basename(filePath);
    return new NextResponse(Readable.toWeb(file) as ReadableStream, {
      status: range ? 206 : 200,
      headers: {
        "Content-Type": mime.getType(filePath) || "application/octet-stream",
        "Accept-Ranges": "bytes",
        "Cache-Control": options?.cacheControl ?? "public, max-age=3600",
        "Content-Length": String(length),
        ...(options?.etag ? { ETag: `"${fileName}"` } : {}),
        ...(range && {
          "Content-Range": `bytes ${range.start}-${range.end}/${size}`,
        }),
      },
    });
  } catch {
    return new NextResponse("No resources found", {
      status: 404,
      headers: { "Content-Type": "text/plain" },
    });
  }
}
