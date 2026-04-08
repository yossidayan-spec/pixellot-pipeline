import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { parseOpportunitiesUpload, generateOpportunitiesTemplate } from "@/lib/excel";

export async function GET(request: NextRequest) {
  // Download template
  const auth = await requireAuth(request, ["SUPER_ADMIN"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const buffer = await generateOpportunitiesTemplate();
  const filename = "pixellot-opportunities-template.xlsx";

  return new NextResponse(buffer as unknown as BodyInit, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request, ["SUPER_ADMIN"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid form data" }, { status: 400 });
  }

  const file = formData.get("file") as File | null;
  if (!file) {
    return NextResponse.json({ error: "No file uploaded" }, { status: 400 });
  }

  if (!file.name.endsWith(".xlsx") && !file.name.endsWith(".xls")) {
    return NextResponse.json(
      { error: "Only Excel files (.xlsx, .xls) are supported" },
      { status: 400 }
    );
  }

  const maxSizeBytes = 10 * 1024 * 1024; // 10MB
  if (file.size > maxSizeBytes) {
    return NextResponse.json(
      { error: "File too large. Maximum size is 10MB." },
      { status: 400 }
    );
  }

  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);

  let opportunities: Awaited<ReturnType<typeof parseOpportunitiesUpload>>;
  try {
    opportunities = await parseOpportunitiesUpload(buffer);
  } catch (e) {
    return NextResponse.json(
      { error: `Failed to parse file: ${(e as Error).message}` },
      { status: 400 }
    );
  }

  if (opportunities.length === 0) {
    return NextResponse.json(
      { error: "No valid opportunities found in the file" },
      { status: 400 }
    );
  }

  // Insert new opportunities only (no updates to existing)
  let added = 0;
  let skipped = 0;

  for (const opp of opportunities) {
    if (!opp.name) continue;

    const existing = await prisma.opportunity.findFirst({
      where: { name: { equals: opp.name, mode: "insensitive" } },
    });

    if (existing) {
      skipped++;
      continue;
    }

    await prisma.opportunity.create({
      data: {
        name: opp.name,
        arr: opp.arr || 0,
        tcv: opp.tcv || 0,
        contractDurationMonths: opp.contractDurationMonths || null,
        notes: opp.notes || null,
        mondayBoardUrl: opp.mondayBoardUrl || null,
        mondayGroupUrl: opp.mondayGroupUrl || null,
      },
    });
    added++;
  }

  return NextResponse.json({
    message: `Import complete: ${added} added, ${skipped} skipped (already exist)`,
    data: { added, skipped, total: opportunities.length },
  });
}
