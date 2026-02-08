import { NextRequest } from "next/server";
import { Role } from "@prisma/client";
import { jsonOk } from "@/lib/http";
import { withApiHandler } from "@/lib/route-handler";
import { requireApiAccess } from "@/lib/api-guard";
import { WorkspaceController } from "@/server/controllers/workspace-controller";

export async function GET(req: NextRequest) {
  return withApiHandler(req, async () => {
    const ctx = await requireApiAccess(req);
    const rules = await WorkspaceController.rules(ctx.workspaceId);
    return jsonOk({ data: rules });
  });
}

export async function POST(req: NextRequest) {
  return withApiHandler(req, async () => {
    const ctx = await requireApiAccess(req, { roles: [Role.OWNER, Role.ADMIN] });
    const rule = await WorkspaceController.createRule(req, ctx.workspaceId, ctx.userId);
    return jsonOk({ data: rule }, 201);
  });
}
