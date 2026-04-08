import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { serializeDecimal, isThisQuarter } from "@/lib/utils";
import type { Stage } from "@/types";
import type { Prisma } from "@prisma/client";

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const where: Prisma.OpportunityWhereInput = {};

  // Access control for USER and VIEWER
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

  const opportunities = await prisma.opportunity.findMany({
    where,
    include: {
      salesOwner: { select: { id: true, name: true, email: true } },
      csOwner: { select: { id: true, name: true, email: true } },
    },
  });

  const stages: Stage[] = ["INTEREST", "PROPOSAL", "NEGOTIATION", "SIGNATURE"];

  const byStage = stages.map((stage) => {
    const stageOpps = opportunities.filter((o) => o.stage === stage);
    return {
      stage,
      count: stageOpps.length,
      arr: stageOpps.reduce((sum, o) => sum + Number(o.arr), 0),
      tcv: stageOpps.reduce((sum, o) => sum + Number(o.tcv), 0),
    };
  });

  const totalARR = opportunities.reduce((sum, o) => sum + Number(o.arr), 0);
  const totalTCV = opportunities.reduce((sum, o) => sum + Number(o.tcv), 0);

  const closingThisQuarter = opportunities.filter(
    (o) => o.targetSignatureDate && isThisQuarter(o.targetSignatureDate)
  );

  return NextResponse.json({
    data: serializeDecimal({
      totalARR,
      totalTCV,
      totalOpportunities: opportunities.length,
      byStage,
      closingThisQuarter,
    }),
  });
}
