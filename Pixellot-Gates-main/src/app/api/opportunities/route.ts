import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { opportunitySchema, opportunityFilterSchema } from "@/lib/validations";
import { serializeDecimal } from "@/lib/utils";
import type { Prisma } from "@prisma/client";

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(request.url);
  const parsed = opportunityFilterSchema.safeParse(Object.fromEntries(searchParams));

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid query parameters" }, { status: 400 });
  }

  const { search, stage, salesOwnerId, csOwnerId, page, pageSize, sortBy, sortOrder } = parsed.data;

  const where: Prisma.OpportunityWhereInput = {};

  // Access control
  if (auth.user.role === "USER" || auth.user.role === "VIEWER") {
    const dbUser = await prisma.user.findUnique({
      where: { id: auth.user.sub },
      select: { seeAllOpportunities: true },
    });

    if (!dbUser?.seeAllOpportunities) {
      where.OR = [
        { salesOwnerId: auth.user.sub },
        { csOwnerId: auth.user.sub },
      ];
    }
  }

  if (search) {
    where.name = { contains: search, mode: "insensitive" };
  }
  if (stage) where.stage = stage;
  if (salesOwnerId) where.salesOwnerId = salesOwnerId;
  if (csOwnerId) where.csOwnerId = csOwnerId;

  const orderBy: Prisma.OpportunityOrderByWithRelationInput =
    sortBy === "salesOwner"
      ? { salesOwner: { name: sortOrder || "asc" } }
      : sortBy
      ? { [sortBy]: sortOrder || "asc" }
      : { createdAt: "desc" };

  const [total, opportunities] = await Promise.all([
    prisma.opportunity.count({ where }),
    prisma.opportunity.findMany({
      where,
      include: {
        salesOwner: { select: { id: true, name: true, email: true } },
        csOwner: { select: { id: true, name: true, email: true } },
      },
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return NextResponse.json({
    data: serializeDecimal(opportunities),
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize),
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireAuth(request, ["ADMIN", "SUPER_ADMIN", "USER"]);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = opportunitySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors[0].message },
      { status: 400 }
    );
  }

  const data = parsed.data;

  const opportunity = await prisma.opportunity.create({
    data: {
      name: data.name,
      stage: data.stage || "INTEREST",
      stageStep: data.stageStep || 1,
      targetNextStageDate: data.targetNextStageDate ? new Date(data.targetNextStageDate) : null,
      targetSignatureDate: data.targetSignatureDate ? new Date(data.targetSignatureDate) : null,
      arr: data.arr || 0,
      tcv: data.tcv || 0,
      contractDurationMonths: data.contractDurationMonths,
      contractType: data.contractType || null,
      notes: data.notes,
      salesOwnerId: data.salesOwnerId || auth.user.sub,
      csOwnerId: data.csOwnerId,
      mondayBoardUrl: data.mondayBoardUrl || null,
      mondayGroupUrl: data.mondayGroupUrl || null,
    },
    include: {
      salesOwner: { select: { id: true, name: true, email: true } },
      csOwner: { select: { id: true, name: true, email: true } },
    },
  });

  return NextResponse.json({ data: serializeDecimal(opportunity) }, { status: 201 });
}
