import mime from "mime";
import { Readable } from "stream";
import { DBlocal } from "@/lib/db";
import { createReadStream } from "fs";
import { stat } from "fs/promises";
import { NextResponse } from "next/server";
import { basename, join, resolve } from "path";

export async function GET() {
  const raw = DBlocal.get().favicon?.trim();
  const favicon = raw ? basename(raw) : "";
  if (!favicon || favicon !== raw || favicon === "config.json") {
    return new NextResponse(null, { status: 404 });
  }

  try {
    const root = resolve(DBlocal.FOLDER_PATH);
    const filePath = resolve(root, favicon);
    if (filePath !== join(root, favicon)) {
      return new NextResponse(null, { status: 404 });
    }
    const { size } = await stat(filePath);
    const file = createReadStream(filePath);
    return new NextResponse(Readable.toWeb(file) as ReadableStream, {
      status: 200,
      headers: {
        "Content-Length": String(size),
        "Cache-Control": "public, max-age=86400",
        "Content-Type": mime.getType(filePath) || "application/octet-stream",
        ETag: `"${favicon}"`,
      },
    });
  } catch {
    return new NextResponse(null, { status: 404 });
  }
}
