import { NextRequest, NextResponse } from "next/server";
import path from "path";
import fs from "fs/promises";

interface RouteParams {
  params: Promise<{ filename: string }>;
}

export async function GET(_request: NextRequest, { params }: RouteParams) {
  const { filename } = await params;

  // Prevent path traversal attacks
  const safeName = path.basename(filename);
  const filePath = path.join(process.cwd(), "public", "uploads", safeName);

  try {
    const fileBuffer = await fs.readFile(filePath);
    const ext = safeName.split(".").pop()?.toLowerCase() || "jpg";
    const mimeTypes: Record<string, string> = {
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      png: "image/png",
      gif: "image/gif",
      webp: "image/webp",
      svg: "image/svg+xml",
    };
    const contentType = mimeTypes[ext] || "application/octet-stream";

    return new NextResponse(fileBuffer, {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }
}
