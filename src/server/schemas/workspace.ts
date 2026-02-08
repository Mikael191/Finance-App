import { Role } from "@prisma/client";
import { z } from "zod";

export const workspaceMemberSchema = z.object({
  email: z.string().email(),
  role: z.nativeEnum(Role).default(Role.MEMBER),
});

export const categoryCreateSchema = z.object({
  parentId: z.string().cuid().optional(),
  name: z.string().min(2).max(100),
  slug: z.string().min(2).max(100).optional(),
  color: z.string().optional(),
  icon: z.string().optional(),
  isIncome: z.boolean().default(false),
});

export const ruleCreateSchema = z.object({
  name: z.string().min(2).max(120),
  descriptionContains: z.string().min(1),
  categoryId: z.string().cuid().optional(),
  accountId: z.string().cuid().optional(),
  applyTagId: z.string().cuid().optional(),
  minAmount: z.coerce.number().optional(),
  maxAmount: z.coerce.number().optional(),
  priority: z.coerce.number().int().min(1).max(999).default(100),
});

