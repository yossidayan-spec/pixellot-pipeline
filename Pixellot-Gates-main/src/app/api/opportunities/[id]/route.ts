import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, canEditOpportunity } from "@/lib/auth";
import { opportunitySchema } from "@/lib/validations";
import { serializeDecimal } from "@/lib/utils";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  const auth = await requireAuth(request);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await params;

  try {
    const opportunity = await prisma.opportunity.findUnique({
      where: { id },
      include: {
        salesOwner: { select: { id: true, name: true, email: true } },
        csOwner: { select: { id: true, name: true, email: true } },
        tasks: {
          include: {
            owner: { select: { id: true, name: true, email: true } },
          },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!opportunity) {
      return NextResponse.json({ error: "Opportunity not found" }, { status: 404 });
    }

    return NextResponse.json({ data: serializeDecimal(opportunity) });
  } catch (err) {
    console.error("Get opportunity error:", err);
    return NextResponse.json({ error: "Failed to load opportunity" }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  const auth = await requireAuth(request);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await params;

  const existing = await prisma.opportunity.findUnique({
    where: { id },
    select: { salesOwnerId: true, csOwnerId: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "Opportunity not found" }, { status: 404 });
  }

  if (!canEditOpportunity(auth.user.role, auth.user.sub, existing.salesOwnerId, existing.csOwnerId)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = opportunitySchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors[0].message },
      { status: 400 }
    );
  }

  const { targetNextStageDate, targetSignatureDate, logoUrl, ...rest } = parsed.data;

  try {
    const opportunity = await prisma.opportunity.update({
      where: { id },
      data: {
        ...rest,
        ...(logoUrl !== undefined && { logoUrl }),
        ...(targetNextStageDate !== undefined && {
          targetNextStageDate: targetNextStageDate ? new Date(targetNextStageDate) : null,
        }),
        ...(targetSignatureDate !== undefined && {
          targetSignatureDate: targetSignatureDate ? new Date(targetSignatureDate) : null,
        }),
      },
      include: {
        salesOwner: { select: { id: true, name: true, email: true } },
        csOwner: { select: { id: true, name: true, email: true } },
        tasks: {
          include: { owner: { select: { id: true, name: true, email: true } } },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    return NextResponse.json({ data: serializeDecimal(opportunity) });
  } catch (err) {
    console.error("Opportunity update error:", err);
    return NextResponse.json({ error: "Failed to update opportunity" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  const auth = await requireAuth(request, ["ADMIN", "SUPER_ADMIN"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await params;

  await prisma.opportunity.delete({ where: { id } });
  return NextResponse.json({ message: "Opportunity deleted successfully" });
}
