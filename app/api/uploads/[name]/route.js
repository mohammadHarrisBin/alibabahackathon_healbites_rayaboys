import { NextResponse } from "next/server";
import { readFile } from "node:fs/promises";
import path from "node:path";

// Serves images uploaded in demo mode (stored in .data/uploads).
// Next does not serve files added to public/ while the server is running.
const TYPES = {
  ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png",
  ".webp": "image/webp", ".gif": "image/gif", ".heic": "image/heic",
  ".avif": "image/avif",
};

export async function GET(req, { params }) {
  const { name } = await params;
  const safe = path.basename(String(name || ""));
  if (!safe || safe.startsWith(".")) {
    return NextResponse.json({ error: "Bad name" }, { status: 400 });
  }
  try {
    const buf = await readFile(path.join(process.cwd(), ".data", "uploads", safe));
    const type = TYPES[path.extname(safe).toLowerCase()] || "application/octet-stream";
    return new NextResponse(buf, {
      headers: { "Content-Type": type, "Cache-Control": "public, max-age=3600" },
    });
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
