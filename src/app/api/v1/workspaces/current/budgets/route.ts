import { NextRequest } from "next/server";
import { jsonOk } from "@/lib/http";
import { withApiHandler } from "@/lib/route-handler";
import { requireApiAccess } from "@/lib/api-guard";
import { BudgetController } from "@/server/controllers/budget-controller";

export async function GET(req: NextRequest) {
  return withApiHandler(req, async () => {
    const ctx = await requireApiAccess(req);
    const budgets = await BudgetController.list(ctx.workspaceId);
    return jsonOk({ data: budgets });
  });
}

export async function POST(req: NextRequest) {
  return withApiHandler(req, async () => {
    const ctx = await requireApiAccess(req);
    const budget = await BudgetController.create(req, ctx.workspaceId, ctx.userId);
    return jsonOk({ data: budget }, 201);
  });
}
