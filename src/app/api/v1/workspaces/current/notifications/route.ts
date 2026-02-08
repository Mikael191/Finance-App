import { NextRequest } from "next/server";
import { jsonOk } from "@/lib/http";
import { withApiHandler } from "@/lib/route-handler";
import { requireApiAccess } from "@/lib/api-guard";
import { NotificationController } from "@/server/controllers/notification-controller";

export async function GET(req: NextRequest) {
  return withApiHandler(req, async () => {
    const ctx = await requireApiAccess(req);
    const notifications = await NotificationController.list(ctx.workspaceId, ctx.userId);
    return jsonOk({ data: notifications });
  });
}

export async function PATCH(req: NextRequest) {
  return withApiHandler(req, async () => {
    const ctx = await requireApiAccess(req);

    const id = req.nextUrl.searchParams.get("id");
    const mode = req.nextUrl.searchParams.get("mode");

    if (mode === "read" && id) {
      await NotificationController.markAsRead(ctx.workspaceId, ctx.userId, id);
      return jsonOk({ data: { success: true } });
    }

    const preference = await NotificationController.updatePreferences(req, ctx.workspaceId, ctx.userId);
    return jsonOk({ data: preference });
  });
}
