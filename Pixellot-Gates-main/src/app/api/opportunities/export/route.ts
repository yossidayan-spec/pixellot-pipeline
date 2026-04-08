import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { exportOpportunitiesToExcel, exportDashboardToExcel } from "@/lib/excel";
import { serializeDecimal, isThisQuarter } from "@/lib/utils";
import type { Stage } from "@/types";
import type { Prisma } from "@prisma/client";

export async function GET(request: NextRequest) {
  const auth = await requireAuth(request);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") || "opportunities";

  const where: Prisma.OpportunityWhereInput = {};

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
    orderBy: { createdAt: "desc" },
  });

  const serialized = serializeDecimal(opportunities);
  let buffer: Buffer;
  let filename: string;

  if (type === "dashboard") {
    const stages: Stage[] = ["INTEREST", "PROPOSAL", "NEGOTIATION", "SIGNATURE"];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const s = serialized as any[];
    const byStage = stages.map((stage) => {
      const stageOpps = s.filter((o) => o.stage === stage);
      return {
        stage,
        count: stageOpps.length,
        arr: stageOpps.reduce((sum: number, o: { arr: number }) => sum + Number(o.arr), 0),
        tcv: stageOpps.reduce((sum: number, o: { tcv: number }) => sum + Number(o.tcv), 0),
      };
    });

    const metrics = {
      totalARR: s.reduce((sum: number, o: { arr: number }) => sum + Number(o.arr), 0),
      totalTCV: s.reduce((sum: number, o: { tcv: number }) => sum + Number(o.tcv), 0),
      totalOpportunities: s.length,
      byStage,
      closingThisQuarter: s.filter((o: { targetSignatureDate: string | null }) =>
        o.targetSignatureDate && isThisQuarter(o.targetSignatureDate)
      ),
    };

    buffer = await exportDashboardToExcel(metrics);
    filename = `pixellot-dashboard-${new Date().toISOString().slice(0, 10)}.xlsx`;
  } else {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    buffer = await exportOpportunitiesToExcel(serialized as any);
    filename = `pixellot-opportunities-${new Date().toISOString().slice(0, 10)}.xlsx`;
  }

  return new NextResponse(buffer as unknown as BodyInit, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Content-Length": String(buffer.length),
    },
  });
}
