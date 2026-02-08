import { NextRequest } from "next/server";
import { jsonOk } from "@/lib/http";
import { withApiHandler } from "@/lib/route-handler";
import { requireApiAccess } from "@/lib/api-guard";
import { InvestmentController } from "@/server/controllers/investment-controller";

export async function GET(req: NextRequest) {
  return withApiHandler(req, async () => {
    const ctx = await requireApiAccess(req);
    const positions = await InvestmentController.listPositions(ctx.workspaceId);
    return jsonOk({ data: positions });
  });
}

export async function POST(req: NextRequest) {
  return withApiHandler(req, async () => {
    const ctx = await requireApiAccess(req);
    const tx = await InvestmentController.createTransaction(req, ctx.workspaceId, ctx.userId);
    return jsonOk({ data: tx }, 201);
  });
}
