import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, canEditOpportunity } from "@/lib/auth";
import { taskSchema } from "@/lib/validations";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: NextRequest, { params }: RouteParams) {
  const auth = await requireAuth(request);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id: opportunityId } = await params;

  const tasks = await prisma.task.findMany({
    where: { opportunityId },
    include: {
      owner: { select: { id: true, name: true, email: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json({ data: tasks });
}

export async function POST(request: NextRequest, { params }: RouteParams) {
  const auth = await requireAuth(request);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id: opportunityId } = await params;

  const opportunity = await prisma.opportunity.findUnique({
    where: { id: opportunityId },
    select: { salesOwnerId: true, csOwnerId: true },
  });

  if (!opportunity) {
    return NextResponse.json({ error: "Opportunity not found" }, { status: 404 });
  }

  if (!canEditOpportunity(auth.user.role, auth.user.sub, opportunity.salesOwnerId, opportunity.csOwnerId)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const parsed = taskSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors[0].message },
      { status: 400 }
    );
  }

  try {
    const task = await prisma.task.create({
      data: {
        opportunityId,
        taskName: parsed.data.taskName,
        status: parsed.data.status || "NOT_STARTED",
        ownerId: parsed.data.ownerId || null,
        notes: parsed.data.notes || null,
      },
      include: {
        owner: { select: { id: true, name: true, email: true } },
      },
    });
    return NextResponse.json({ data: task }, { status: 201 });
  } catch (err) {
    console.error("Task create error:", err);
    return NextResponse.json({ error: "Failed to create task: " + String(err) }, { status: 500 });
  }
}
