import { Prisma, PrismaClient, RecurrenceFrequency, Role, TransactionType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  await prisma.$transaction([
    prisma.auditLog.deleteMany(),
    prisma.notification.deleteMany(),
    prisma.automationRule.deleteMany(),
    prisma.subscription.deleteMany(),
    prisma.investmentTransaction.deleteMany(),
    prisma.investmentPosition.deleteMany(),
    prisma.investmentAsset.deleteMany(),
    prisma.debtPayment.deleteMany(),
    prisma.debtPaymentPlan.deleteMany(),
    prisma.debt.deleteMany(),
    prisma.goalContribution.deleteMany(),
    prisma.goal.deleteMany(),
    prisma.budgetItem.deleteMany(),
    prisma.budget.deleteMany(),
    prisma.transactionTag.deleteMany(),
    prisma.transactionAttachment.deleteMany(),
    prisma.reconciliationMatch.deleteMany(),
    prisma.importRow.deleteMany(),
    prisma.transaction.deleteMany(),
    prisma.importBatch.deleteMany(),
    prisma.accountBalanceSnapshot.deleteMany(),
    prisma.account.deleteMany(),
    prisma.tag.deleteMany(),
    prisma.category.deleteMany(),
    prisma.notificationPreference.deleteMany(),
    prisma.membership.deleteMany(),
    prisma.authProviderAccount.deleteMany(),
    prisma.passwordResetToken.deleteMany(),
    prisma.emailVerificationToken.deleteMany(),
    prisma.workspace.deleteMany(),
    prisma.user.deleteMany(),
  ]);

  const passwordHash = await bcrypt.hash("Password123", 12);

  const user = await prisma.user.create({
    data: {
      name: "Demo User",
      email: "demo@finance.app",
      emailVerifiedAt: new Date(),
      passwordHash,
      locale: "pt-BR",
      timezone: "America/Sao_Paulo",
      defaultCurrency: "BRL",
    },
  });

  const workspace = await prisma.workspace.create({
    data: {
      name: "Demo Workspace",
      slug: "demo-workspace",
      ownerId: user.id,
    },
  });

  await prisma.membership.create({
    data: {
      workspaceId: workspace.id,
      userId: user.id,
      role: Role.OWNER,
      canManageMembers: true,
      canEdit: true,
      canRead: true,
    },
  });

  await prisma.notificationPreference.create({
    data: {
      workspaceId: workspace.id,
      userId: user.id,
      emailEnabled: true,
      inAppEnabled: true,
      budgetAlerts: true,
      dueReminders: true,
      weeklySummary: true,
    },
  });

  const [foodCategory, housingCategory, salaryCategory, subscriptionsCategory] = await Promise.all([
    prisma.category.create({
      data: {
        workspaceId: workspace.id,
        name: "Alimentação",
        slug: "alimentacao",
        color: "#10b981",
      },
    }),
    prisma.category.create({
      data: {
        workspaceId: workspace.id,
        name: "Moradia",
        slug: "moradia",
        color: "#0ea5e9",
      },
    }),
    prisma.category.create({
      data: {
        workspaceId: workspace.id,
        name: "Salário",
        slug: "salario",
        color: "#22c55e",
        isIncome: true,
      },
    }),
    prisma.category.create({
      data: {
        workspaceId: workspace.id,
        name: "Assinaturas",
        slug: "assinaturas",
        color: "#f59e0b",
      },
    }),
  ]);

  const [checking, credit] = await Promise.all([
    prisma.account.create({
      data: {
        workspaceId: workspace.id,
        name: "Conta Principal",
        type: "CHECKING",
        currency: "BRL",
        initialBalance: new Prisma.Decimal(12000),
        currentBalance: new Prisma.Decimal(12000),
      },
    }),
    prisma.account.create({
      data: {
        workspaceId: workspace.id,
        name: "Cartão Gold",
        type: "CREDIT",
        currency: "BRL",
        initialBalance: new Prisma.Decimal(0),
        currentBalance: new Prisma.Decimal(0),
        creditLimit: new Prisma.Decimal(15000),
      },
    }),
  ]);

  const now = new Date();
  const txData = [
    {
      type: TransactionType.INCOME,
      amount: 8500,
      description: "Salário Empresa X",
      categoryId: salaryCategory.id,
      accountId: checking.id,
      occurredAt: new Date(now.getFullYear(), now.getMonth(), 5),
    },
    {
      type: TransactionType.EXPENSE,
      amount: 980,
      description: "Mercado do mês",
      categoryId: foodCategory.id,
      accountId: credit.id,
      occurredAt: new Date(now.getFullYear(), now.getMonth(), 8),
    },
    {
      type: TransactionType.EXPENSE,
      amount: 2200,
      description: "Aluguel",
      categoryId: housingCategory.id,
      accountId: checking.id,
      occurredAt: new Date(now.getFullYear(), now.getMonth(), 10),
    },
    {
      type: TransactionType.EXPENSE,
      amount: 59,
      description: "Streaming Plus",
      categoryId: subscriptionsCategory.id,
      accountId: checking.id,
      occurredAt: new Date(now.getFullYear(), now.getMonth(), 12),
    },
  ];

  for (const tx of txData) {
    await prisma.transaction.create({
      data: {
        workspaceId: workspace.id,
        accountId: tx.accountId,
        type: tx.type,
        amount: new Prisma.Decimal(tx.amount),
        currency: "BRL",
        description: tx.description,
        normalizedDescription: tx.description.toLowerCase(),
        occurredAt: tx.occurredAt,
        categoryId: tx.categoryId,
        createdById: user.id,
      },
    });
  }

  await prisma.budget.create({
    data: {
      workspaceId: workspace.id,
      month: now.getMonth() + 1,
      year: now.getFullYear(),
      name: "Mensal",
      carryOver: true,
      items: {
        create: [
          {
            categoryId: foodCategory.id,
            limitAmount: new Prisma.Decimal(1500),
          },
          {
            categoryId: housingCategory.id,
            limitAmount: new Prisma.Decimal(2500),
          },
        ],
      },
    },
  });

  const goal = await prisma.goal.create({
    data: {
      workspaceId: workspace.id,
      name: "Reserva de emergência",
      targetAmount: new Prisma.Decimal(30000),
      currentAmount: new Prisma.Decimal(9500),
      currency: "BRL",
      monthlyContribution: new Prisma.Decimal(1500),
      targetDate: new Date(now.getFullYear() + 1, 11, 31),
    },
  });

  await prisma.goalContribution.create({
    data: {
      workspaceId: workspace.id,
      goalId: goal.id,
      amount: new Prisma.Decimal(1500),
      contributedAt: new Date(now.getFullYear(), now.getMonth(), 15),
      note: "Aporte mensal",
    },
  });

  await prisma.debt.create({
    data: {
      workspaceId: workspace.id,
      name: "Cartão Gold - Parcelado",
      type: "CREDIT_CARD",
      principalAmount: new Prisma.Decimal(5000),
      currentBalance: new Prisma.Decimal(3200),
      interestRate: new Prisma.Decimal(0.08),
      minimumPayment: new Prisma.Decimal(450),
      dueDay: 15,
      strategy: "AVALANCHE",
      startDate: new Date(now.getFullYear(), now.getMonth() - 2, 15),
    },
  });

  const asset = await prisma.investmentAsset.create({
    data: {
      workspaceId: workspace.id,
      symbol: "PETR4",
      name: "Petrobras PN",
      type: "STOCK",
      currency: "BRL",
    },
  });

  await prisma.investmentPosition.create({
    data: {
      workspaceId: workspace.id,
      assetId: asset.id,
      quantity: new Prisma.Decimal(150),
      avgCost: new Prisma.Decimal(31.25),
      totalInvested: new Prisma.Decimal(4687.5),
      marketPrice: new Prisma.Decimal(34.1),
      marketValue: new Prisma.Decimal(5115),
    },
  });

  await prisma.subscription.create({
    data: {
      workspaceId: workspace.id,
      accountId: checking.id,
      categoryId: subscriptionsCategory.id,
      name: "Streaming Plus",
      amount: new Prisma.Decimal(59),
      currency: "BRL",
      frequency: RecurrenceFrequency.MONTHLY,
      nextDueDate: new Date(now.getFullYear(), now.getMonth() + 1, 12),
      reminderDays: 3,
    },
  });

  await prisma.automationRule.create({
    data: {
      workspaceId: workspace.id,
      name: "Regra supermercado",
      descriptionContains: "mercado",
      categoryId: foodCategory.id,
      priority: 50,
    },
  });

  await prisma.notification.create({
    data: {
      workspaceId: workspace.id,
      userId: user.id,
      type: "SYSTEM",
      channel: "IN_APP",
      title: "Bem-vindo ao demo",
      body: "Seu workspace de demonstração foi configurado com sucesso.",
      sentAt: new Date(),
    },
  });

  await prisma.auditLog.create({
    data: {
      workspaceId: workspace.id,
      actorId: user.id,
      action: "seed.initialized",
      entityType: "Workspace",
      entityId: workspace.id,
      metadata: {
        source: "prisma/seed.ts",
      },
    },
  });

  console.log("Seed completed:", {
    userEmail: user.email,
    workspace: workspace.slug,
    loginPassword: "Password123",
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
