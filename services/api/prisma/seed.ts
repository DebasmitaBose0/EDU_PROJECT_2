import dotenv from "dotenv";
import path from "path";
dotenv.config({ path: path.resolve(__dirname, "../../../.env") });
dotenv.config();

import { PrismaClient, PlanTier, SubscriptionStatus, UsageMetric, WorkspaceRole } from "@prisma/client";
import bcrypt from "bcryptjs";
import { PLAN_LIMITS } from "@saas/shared";

const prisma = new PrismaClient();

function getCurrentPeriodWindow(now = new Date()) {
  const periodStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0));
  const periodEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1, 0, 0, 0));
  return { periodStart, periodEnd };
}

async function seedUsage(
  workspaceId: string,
  plan: PlanTier,
  overrides: Partial<Record<UsageMetric, number>>
) {
  const { periodStart, periodEnd } = getCurrentPeriodWindow();
  const planConfig = PLAN_LIMITS[plan];

  for (const metric of Object.keys(planConfig.limits) as UsageMetric[]) {
    await prisma.usageRecord.upsert({
      where: {
        workspaceId_metric_periodStart: {
          workspaceId,
          metric,
          periodStart,
        },
      },
      update: {
        limit: planConfig.limits[metric],
        used: overrides[metric] ?? 0,
      },
      create: {
        workspaceId,
        metric,
        periodStart,
        periodEnd,
        limit: planConfig.limits[metric],
        used: overrides[metric] ?? 0,
      },
    });
  }
}

async function main() {
  console.log("Seeding Multi-Tenant SaaS Dashboard database...");

  const passwordHash = await bcrypt.hash("Password123!", 12);
  const { periodStart, periodEnd } = getCurrentPeriodWindow();

  // 3 Users across roles (Alice is also Platform Super Admin for /admin panel)
  const alice = await prisma.user.upsert({
    where: { email: "alice@acme.dev" },
    update: { isSuperAdmin: true },
    create: {
      name: "Alice Mercer",
      email: "alice@acme.dev",
      passwordHash,
      isSuperAdmin: true,
    },
  });

  const ben = await prisma.user.upsert({
    where: { email: "ben@acme.dev" },
    update: {},
    create: {
      name: "Ben Carter",
      email: "ben@acme.dev",
      passwordHash,
    },
  });

  const clara = await prisma.user.upsert({
    where: { email: "clara@acme.dev" },
    update: {},
    create: {
      name: "Clara Lin",
      email: "clara@acme.dev",
      passwordHash,
    },
  });

  // Workspace 1: Acme AI (PRO / ACTIVE)
  const acme = await prisma.workspace.upsert({
    where: { slug: "acme-ai" },
    update: {},
    create: {
      name: "Acme AI Labs",
      slug: "acme-ai",
    },
  });

  await prisma.subscription.upsert({
    where: { workspaceId: acme.id },
    update: {
      plan: PlanTier.PRO,
      status: SubscriptionStatus.ACTIVE,
      currentPeriodStart: periodStart,
      currentPeriodEnd: periodEnd,
      gracePeriodEndsAt: null,
    },
    create: {
      workspaceId: acme.id,
      plan: PlanTier.PRO,
      status: SubscriptionStatus.ACTIVE,
      currentPeriodStart: periodStart,
      currentPeriodEnd: periodEnd,
      stripeCustomerId: "cus_demo_acme_ai",
      stripeSubscriptionId: "sub_demo_acme_ai",
    },
  });

  // Workspace 2: Northstar Ops (FREE / PAST_DUE with grace period)
  const graceEnd = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
  const northstar = await prisma.workspace.upsert({
    where: { slug: "northstar-ops" },
    update: {},
    create: {
      name: "Northstar Ops",
      slug: "northstar-ops",
    },
  });

  await prisma.subscription.upsert({
    where: { workspaceId: northstar.id },
    update: {
      plan: PlanTier.FREE,
      status: SubscriptionStatus.PAST_DUE,
      currentPeriodStart: periodStart,
      currentPeriodEnd: periodEnd,
      gracePeriodEndsAt: graceEnd,
    },
    create: {
      workspaceId: northstar.id,
      plan: PlanTier.FREE,
      status: SubscriptionStatus.PAST_DUE,
      currentPeriodStart: periodStart,
      currentPeriodEnd: periodEnd,
      gracePeriodEndsAt: graceEnd,
      stripeCustomerId: "cus_demo_northstar",
      stripeSubscriptionId: "sub_demo_northstar",
    },
  });

  // Memberships
  const memberships = [
    { workspaceId: acme.id, userId: alice.id, role: WorkspaceRole.OWNER },
    { workspaceId: acme.id, userId: ben.id, role: WorkspaceRole.ADMIN },
    { workspaceId: acme.id, userId: clara.id, role: WorkspaceRole.MEMBER },
    // Clara is OWNER of Northstar, Alice is ADMIN so multi-workspace switching is immediately demonstrable
    { workspaceId: northstar.id, userId: clara.id, role: WorkspaceRole.OWNER },
    { workspaceId: northstar.id, userId: alice.id, role: WorkspaceRole.ADMIN },
  ];

  for (const m of memberships) {
    await prisma.workspaceMember.upsert({
      where: {
        workspaceId_userId: {
          workspaceId: m.workspaceId,
          userId: m.userId,
        },
      },
      update: { role: m.role },
      create: m,
    });
  }

  // Sample Projects
  const existingAcmeProjects = await prisma.project.count({
    where: { workspaceId: acme.id },
  });
  if (existingAcmeProjects === 0) {
    await prisma.project.createMany({
      data: [
        {
          workspaceId: acme.id,
          name: "Support Copilot",
          description: "Automated ticket triage and reply drafting pipeline.",
          createdById: alice.id,
        },
        {
          workspaceId: acme.id,
          name: "Billing Digest Agent",
          description: "Weekly revenue anomaly summary for finance leads.",
          createdById: ben.id,
        },
        {
          workspaceId: acme.id,
          name: "SDK Eval Suite",
          description: "Nightly latency and hallucination regression tests.",
          createdById: clara.id,
        },
      ],
    });
  }

  const existingNorthstarProjects = await prisma.project.count({
    where: { workspaceId: northstar.id },
  });
  if (existingNorthstarProjects === 0) {
    await prisma.project.create({
      data: {
        workspaceId: northstar.id,
        name: "Incident Runbook Bot",
        description: "On-call alert summarizer integrated with Slack.",
        createdById: clara.id,
      },
    });
  }

  // Usage Records (Northstar near AI quota to easily test 429)
  await seedUsage(acme.id, PlanTier.PRO, {
    AI_REQUESTS: 342,
    API_CALLS: 14_280,
    PROJECTS: 3,
    SEATS: 3,
  });

  await seedUsage(northstar.id, PlanTier.FREE, {
    AI_REQUESTS: 19,
    API_CALLS: 460,
    PROJECTS: 1,
    SEATS: 2,
  });

  // Sample Audit Logs
  const existingLogs = await prisma.auditLog.count({
    where: { workspaceId: acme.id },
  });
  if (existingLogs === 0) {
    await prisma.auditLog.createMany({
      data: [
        {
          workspaceId: acme.id,
          actorUserId: alice.id,
          action: "workspace.created",
          targetType: "workspace",
          targetId: acme.id,
          metadata: { slug: "acme-ai" },
        },
        {
          workspaceId: acme.id,
          actorUserId: alice.id,
          action: "billing.plan_changed",
          targetType: "subscription",
          metadata: { from: "FREE", to: "PRO" },
        },
        {
          workspaceId: acme.id,
          actorUserId: ben.id,
          action: "member.invited",
          targetType: "user",
          targetId: clara.id,
          metadata: { email: "clara@acme.dev", role: "MEMBER" },
        },
        {
          workspaceId: northstar.id,
          actorUserId: clara.id,
          action: "billing.payment_past_due",
          targetType: "subscription",
          metadata: { status: "PAST_DUE", graceDays: 5 },
        },
      ],
    });
  }

  // Sample Invoices
  const prevPeriodStart = new Date(Date.UTC(periodStart.getUTCFullYear(), periodStart.getUTCMonth() - 1, 1));
  const prevPeriodEnd = new Date(Date.UTC(periodStart.getUTCFullYear(), periodStart.getUTCMonth(), 1));

  await prisma.invoice.upsert({
    where: { invoiceNumber: "INV-ACME-2026-001" },
    update: {},
    create: {
      workspaceId: acme.id,
      invoiceNumber: "INV-ACME-2026-001",
      stripeInvoiceId: "in_demo_acme_001",
      plan: PlanTier.PRO,
      amountCents: 2900,
      currency: "usd",
      status: "PAID",
      periodStart: prevPeriodStart,
      periodEnd: prevPeriodEnd,
      paidAt: prevPeriodStart,
    },
  });

  await prisma.invoice.upsert({
    where: { invoiceNumber: "INV-ACME-2026-002" },
    update: {},
    create: {
      workspaceId: acme.id,
      invoiceNumber: "INV-ACME-2026-002",
      stripeInvoiceId: "in_demo_acme_002",
      plan: PlanTier.PRO,
      amountCents: 2900,
      currency: "usd",
      status: "PAID",
      periodStart,
      periodEnd,
      paidAt: periodStart,
    },
  });

  await prisma.invoice.upsert({
    where: { invoiceNumber: "INV-NSTAR-2026-001" },
    update: {},
    create: {
      workspaceId: northstar.id,
      invoiceNumber: "INV-NSTAR-2026-001",
      stripeInvoiceId: "in_demo_northstar_001",
      plan: PlanTier.PRO,
      amountCents: 2900,
      currency: "usd",
      status: "OPEN",
      periodStart,
      periodEnd,
      paidAt: null,
    },
  });

  // Sample Pending Invitation
  await prisma.invitation.upsert({
    where: { token: "demo_invite_acme_member_001" },
    update: {},
    create: {
      workspaceId: acme.id,
      email: "david@acme.dev",
      role: WorkspaceRole.MEMBER,
      token: "demo_invite_acme_member_001",
      status: "PENDING",
      invitedById: alice.id,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  console.log("Seed complete!");
  console.log("Demo credentials (all use password: Password123!):");
  console.log("  - alice@acme.dev  (OWNER of acme-ai, ADMIN of northstar-ops)");
  console.log("  - ben@acme.dev    (ADMIN of acme-ai)");
  console.log("  - clara@acme.dev  (MEMBER of acme-ai, OWNER of northstar-ops)");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
