import { NextRequest } from "next/server";
import { jsonOk } from "@/lib/http";
import { withApiHandler } from "@/lib/route-handler";
import { requireApiAccess } from "@/lib/api-guard";
import { InvestmentController } from "@/server/controllers/investment-controller";

export async function GET(req: NextRequest) {
  return withApiHandler(req, async () => {
    const ctx = await requireApiAccess(req);
    const assets = await InvestmentController.listAssets(ctx.workspaceId);
    return jsonOk({ data: assets });
  });
}

export async function POST(req: NextRequest) {
  return withApiHandler(req, async () => {
    const ctx = await requireApiAccess(req);
    const asset = await InvestmentController.createAsset(req, ctx.workspaceId, ctx.userId);
    return jsonOk({ data: asset }, 201);
  });
}
