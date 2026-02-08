import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";

export class WorkspaceRepository {
  static findWorkspaceById(id: string) {
    return prisma.workspace.findFirst({
      where: { id, deletedAt: null },
      include: {
        memberships: {
          include: {
            user: true,
          },
          orderBy: { createdAt: "asc" },
        },
      },
    });
  }

  static addMember(data: Prisma.MembershipCreateInput) {
    return prisma.membership.create({ data });
  }

  static listCategories(workspaceId: string) {
    return prisma.category.findMany({
      where: {
        workspaceId,
        deletedAt: null,
      },
      orderBy: { name: "asc" },
    });
  }

  static createCategory(data: Prisma.CategoryCreateInput) {
    return prisma.category.create({ data });
  }

  static listRules(workspaceId: string) {
    return prisma.automationRule.findMany({
      where: { workspaceId },
      orderBy: { priority: "asc" },
    });
  }

  static createRule(data: Prisma.AutomationRuleCreateInput) {
    return prisma.automationRule.create({ data });
  }
}

