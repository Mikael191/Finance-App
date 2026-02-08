import { NextRequest } from "next/server";
import { jsonOk } from "@/lib/http";
import { withApiHandler } from "@/lib/route-handler";
import { requireApiAccess } from "@/lib/api-guard";
import { SubscriptionController } from "@/server/controllers/subscription-controller";

export async function GET(req: NextRequest) {
  return withApiHandler(req, async () => {
    const ctx = await requireApiAccess(req);
    const subscriptions = await SubscriptionController.list(ctx.workspaceId);
    return jsonOk({ data: subscriptions });
  });
}

export async function POST(req: NextRequest) {
  return withApiHandler(req, async () => {
    const ctx = await requireApiAccess(req);
    const subscription = await SubscriptionController.create(req, ctx.workspaceId, ctx.userId);
    return jsonOk({ data: subscription }, 201);
  });
}
