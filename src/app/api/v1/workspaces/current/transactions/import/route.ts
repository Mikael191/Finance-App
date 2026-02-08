import { NextRequest } from "next/server";
import { jsonOk } from "@/lib/http";
import { withApiHandler } from "@/lib/route-handler";
import { requireApiAccess } from "@/lib/api-guard";
import { TransactionController } from "@/server/controllers/transaction-controller";

export async function POST(req: NextRequest) {
  return withApiHandler(req, async () => {
    const ctx = await requireApiAccess(req, {
      rateLimitKey: "transactions:import",
      maxRequests: 30,
      windowSeconds: 3600,
    });

    const batch = await TransactionController.import(req, ctx.workspaceId, ctx.userId);
    return jsonOk({ data: batch }, 201);
  });
}
