import { Role } from "@prisma/client";
import { prisma } from "@/lib/db";
import { createAuditLog } from "@/lib/audit";
import { ApiError } from "@/lib/problem";
import { WorkspaceRepository } from "@/server/repositories/workspace-repository";
import {
  categoryCreateSchema,
  ruleCreateSchema,
  workspaceMemberSchema,
} from "@/server/schemas/workspace";
import { slugify } from "@/lib/utils";
import { z } from "zod";

export class WorkspaceService {
  static async getCurrent(workspaceId: string) {
    const workspace = await WorkspaceRepository.findWorkspaceById(workspaceId);
    if (!workspace) {
      throw new ApiError({ status: 404, title: "Workspace not found" });
    }

    return workspace;
  }

  static async addMember(
    workspaceId: string,
    actorId: string,
    actorRole: Role,
    rawInput: z.infer<typeof workspaceMemberSchema>,
  ) {
    if (actorRole !== Role.OWNER && actorRole !== Role.ADMIN) {
      throw new ApiError({ status: 403, title: "Only owner/admin can invite members" });
    }

    const input = workspaceMemberSchema.parse(rawInput);

    const user = await prisma.user.findUnique({
      where: {
        email: input.email.toLowerCase(),
      },
    });

    if (!user) {
      throw new ApiError({
        status: 404,
        title: "User not found",
        detail: "The invited user must register before being added",
      });
    }

    const member = await WorkspaceRepository.addMember({
      workspace: {
        connect: {
          id: workspaceId,
        },
      },
      user: {
        connect: {
          id: user.id,
        },
      },
      role: input.role,
      canManageMembers: input.role !== Role.MEMBER,
      canEdit: input.role !== Role.MEMBER,
      canRead: true,
    });

    await createAuditLog({
      workspaceId,
      actorId,
      action: "workspace.member.add",
      entityType: "Membership",
      entityId: member.id,
      metadata: input,
    });

    return member;
  }

  static async listCategories(workspaceId: string) {
    return WorkspaceRepository.listCategories(workspaceId);
  }

  static async createCategory(workspaceId: string, actorId: string, rawInput: z.infer<typeof categoryCreateSchema>) {
    const input = categoryCreateSchema.parse(rawInput);

    const category = await WorkspaceRepository.createCategory({
      workspace: {
        connect: {
          id: workspaceId,
        },
      },
      parent: input.parentId
        ? {
            connect: {
              id: input.parentId,
            },
          }
        : undefined,
      name: input.name,
      slug: input.slug ? slugify(input.slug) : slugify(input.name),
      color: input.color,
      icon: input.icon,
      isIncome: input.isIncome,
    });

    await createAuditLog({
      workspaceId,
      actorId,
      action: "workspace.category.create",
      entityType: "Category",
      entityId: category.id,
      metadata: input,
    });

    return category;
  }

  static async listRules(workspaceId: string) {
    return WorkspaceRepository.listRules(workspaceId);
  }

  static async createRule(workspaceId: string, actorId: string, rawInput: z.infer<typeof ruleCreateSchema>) {
    const input = ruleCreateSchema.parse(rawInput);

    const rule = await WorkspaceRepository.createRule({
      workspace: {
        connect: {
          id: workspaceId,
        },
      },
      name: input.name,
      descriptionContains: input.descriptionContains,
      category: input.categoryId
        ? {
            connect: {
              id: input.categoryId,
            },
          }
        : undefined,
      account: input.accountId
        ? {
            connect: {
              id: input.accountId,
            },
          }
        : undefined,
      applyTag: input.applyTagId
        ? {
            connect: {
              id: input.applyTagId,
            },
          }
        : undefined,
      minAmount: input.minAmount,
      maxAmount: input.maxAmount,
      priority: input.priority,
      isActive: true,
    });

    await createAuditLog({
      workspaceId,
      actorId,
      action: "workspace.rule.create",
      entityType: "AutomationRule",
      entityId: rule.id,
      metadata: input,
    });

    return rule;
  }
}
