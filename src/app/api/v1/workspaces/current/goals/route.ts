import { NextRequest } from "next/server";
import { jsonOk } from "@/lib/http";
import { withApiHandler } from "@/lib/route-handler";
import { requireApiAccess } from "@/lib/api-guard";
import { GoalController } from "@/server/controllers/goal-controller";

export async function GET(req: NextRequest) {
  return withApiHandler(req, async () => {
    const ctx = await requireApiAccess(req);
    const goals = await GoalController.list(ctx.workspaceId);
    return jsonOk({ data: goals });
  });
}

export async function POST(req: NextRequest) {
  return withApiHandler(req, async () => {
    const ctx = await requireApiAccess(req);

    const mode = req.nextUrl.searchParams.get("mode");
    if (mode === "contribution") {
      const contribution = await GoalController.addContribution(req, ctx.workspaceId, ctx.userId);
      return jsonOk({ data: contribution }, 201);
    }

    const goal = await GoalController.create(req, ctx.workspaceId, ctx.userId);
    return jsonOk({ data: goal }, 201);
  });
}
