import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth, canEditOpportunity } from "@/lib/auth";
import { taskSchema } from "@/lib/validations";

interface RouteParams {
  params: Promise<{ id: string; taskId: string }>;
}

export async function PATCH(request: NextRequest, { params }: RouteParams) {
  const auth = await requireAuth(request);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id: opportunityId, taskId } = await params;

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

  const parsed = taskSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors[0].message },
      { status: 400 }
    );
  }

  try {
    const task = await prisma.task.update({
      where: { id: taskId, opportunityId },
      data: parsed.data,
      include: {
        owner: { select: { id: true, name: true, email: true } },
      },
    });
    return NextResponse.json({ data: task });
  } catch (err) {
    console.error("Task update error:", err);
    return NextResponse.json({ error: "Failed to update task: " + String(err) }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: RouteParams) {
  const auth = await requireAuth(request);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id: opportunityId, taskId } = await params;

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

  try {
    await prisma.task.delete({ where: { id: taskId, opportunityId } });
    return NextResponse.json({ message: "Task deleted" });
  } catch (err) {
    console.error("Task delete error:", err);
    return NextResponse.json({ error: "Failed to delete task: " + String(err) }, { status: 500 });
  }
}
