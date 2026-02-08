import { NextRequest } from "next/server";
import { jsonOk } from "@/lib/http";
import { withApiHandler } from "@/lib/route-handler";
import { requireApiAccess } from "@/lib/api-guard";
import { TransactionController } from "@/server/controllers/transaction-controller";

export async function GET(req: NextRequest) {
  return withApiHandler(req, async () => {
    const ctx = await requireApiAccess(req);
    const transactions = await TransactionController.list(req, ctx.workspaceId);
    return jsonOk({ data: transactions });
  });
}

export async function POST(req: NextRequest) {
  return withApiHandler(req, async () => {
    const ctx = await requireApiAccess(req, { rateLimitKey: "transactions:create", maxRequests: 180 });
    const transaction = await TransactionController.create(req, ctx.workspaceId, ctx.userId);
    return jsonOk({ data: transaction }, 201);
  });
}
