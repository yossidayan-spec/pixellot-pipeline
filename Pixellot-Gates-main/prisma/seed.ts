import { PrismaClient, Role, Stage, ContractType, TaskStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("🌱 Seeding database...");

  // Create Super Admin user
  const superAdminHash = await bcrypt.hash("SuperAdmin123!", 12);
  const superAdmin = await prisma.user.upsert({
    where: { email: "superadmin@pixellot.tv" },
    update: {},
    create: {
      name: "Super Admin",
      email: "superadmin@pixellot.tv",
      passwordHash: superAdminHash,
      role: Role.SUPER_ADMIN,
      seeAllOpportunities: true,
    },
  });
  console.log("✅ Created super admin:", superAdmin.email);

  // Create Admin user
  const adminHash = await bcrypt.hash("Admin123!", 12);
  const admin = await prisma.user.upsert({
    where: { email: "admin@pixellot.tv" },
    update: {},
    create: {
      name: "Admin User",
      email: "admin@pixellot.tv",
      passwordHash: adminHash,
      role: Role.ADMIN,
      seeAllOpportunities: true,
    },
  });
  console.log("✅ Created admin:", admin.email);

  // Create Sales user
  const salesHash = await bcrypt.hash("Sales123!", 12);
  const salesUser = await prisma.user.upsert({
    where: { email: "sales@pixellot.tv" },
    update: {},
    create: {
      name: "Sales Rep",
      email: "sales@pixellot.tv",
      passwordHash: salesHash,
      role: Role.USER,
    },
  });
  console.log("✅ Created sales user:", salesUser.email);

  // Create CS user
  const csHash = await bcrypt.hash("CS123!", 12);
  const csUser = await prisma.user.upsert({
    where: { email: "cs@pixellot.tv" },
    update: {},
    create: {
      name: "CS Manager",
      email: "cs@pixellot.tv",
      passwordHash: csHash,
      role: Role.USER,
    },
  });
  console.log("✅ Created CS user:", csUser.email);

  // Create Viewer user
  const viewerHash = await bcrypt.hash("Viewer123!", 12);
  const viewer = await prisma.user.upsert({
    where: { email: "viewer@pixellot.tv" },
    update: {},
    create: {
      name: "Viewer User",
      email: "viewer@pixellot.tv",
      passwordHash: viewerHash,
      role: Role.VIEWER,
    },
  });
  console.log("✅ Created viewer:", viewer.email);

  // Create sample opportunities
  const opp1 = await prisma.opportunity.create({
    data: {
      name: "FC Barcelona Digital Suite",
      stage: Stage.PROPOSAL,
      stageStep: 2,
      targetNextStageDate: new Date("2026-04-15"),
      targetSignatureDate: new Date("2026-06-30"),
      arr: 120000,
      tcv: 360000,
      contractDurationMonths: 36,
      contractType: ContractType.CAAS,
      notes: "Key decision makers engaged. Technical evaluation in progress.",
      salesOwnerId: salesUser.id,
      csOwnerId: csUser.id,
      mondayBoardUrl: "https://monday.com/boards/123456",
      mondayGroupUrl: "https://monday.com/boards/123456/groups/group_1",
    },
  });

  await prisma.task.createMany({
    data: [
      {
        opportunityId: opp1.id,
        taskName: "Send technical proposal",
        status: TaskStatus.DONE,
        ownerId: salesUser.id,
        notes: "Sent on March 10",
      },
      {
        opportunityId: opp1.id,
        taskName: "Schedule demo with CTO",
        status: TaskStatus.ONGOING,
        ownerId: salesUser.id,
      },
      {
        opportunityId: opp1.id,
        taskName: "Prepare ROI analysis",
        status: TaskStatus.NOT_STARTED,
        ownerId: csUser.id,
      },
    ],
  });

  const opp2 = await prisma.opportunity.create({
    data: {
      name: "NBA Academy APAC",
      stage: Stage.NEGOTIATION,
      stageStep: 1,
      targetNextStageDate: new Date("2026-03-31"),
      targetSignatureDate: new Date("2026-05-15"),
      arr: 85000,
      tcv: 170000,
      contractDurationMonths: 24,
      contractType: ContractType.PER_GAME,
      notes: "In final negotiation. Contract terms being reviewed by legal.",
      salesOwnerId: salesUser.id,
      csOwnerId: csUser.id,
      mondayBoardUrl: "https://monday.com/boards/789012",
      mondayGroupUrl: "https://monday.com/boards/789012/groups/group_2",
    },
  });

  await prisma.task.create({
    data: {
      opportunityId: opp2.id,
      taskName: "Legal review of contract",
      status: TaskStatus.ONGOING,
      ownerId: admin.id,
      notes: "Expected completion: March 20",
    },
  });

  const opp3 = await prisma.opportunity.create({
    data: {
      name: "Premier League Club Tier-1",
      stage: Stage.INTEREST,
      stageStep: 3,
      targetNextStageDate: new Date("2026-04-30"),
      targetSignatureDate: new Date("2026-08-01"),
      arr: 200000,
      tcv: 600000,
      contractDurationMonths: 36,
      contractType: ContractType.CAAS,
      notes: "Strong interest from digital transformation team.",
      salesOwnerId: salesUser.id,
    },
  });

  const opp4 = await prisma.opportunity.create({
    data: {
      name: "University Sports Network",
      stage: Stage.SIGNATURE,
      stageStep: 2,
      targetNextStageDate: new Date("2026-03-25"),
      targetSignatureDate: new Date("2026-03-25"),
      arr: 45000,
      tcv: 135000,
      contractDurationMonths: 36,
      contractType: ContractType.CAAS,
      notes: "Awaiting signature from procurement team.",
      salesOwnerId: salesUser.id,
      csOwnerId: csUser.id,
    },
  });

  console.log("✅ Created sample opportunities:", [opp1.name, opp2.name, opp3.name, opp4.name].join(", "));
  console.log("\n🎉 Seeding complete!\n");
  console.log("Default credentials:");
  console.log("  Super Admin: superadmin@pixellot.tv / SuperAdmin123!");
  console.log("  Admin:       admin@pixellot.tv / Admin123!");
  console.log("  Sales:       sales@pixellot.tv / Sales123!");
  console.log("  CS:          cs@pixellot.tv / CS123!");
  console.log("  Viewer:      viewer@pixellot.tv / Viewer123!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
