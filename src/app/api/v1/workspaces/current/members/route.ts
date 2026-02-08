import { NextRequest } from "next/server";
import { Role } from "@prisma/client";
import { jsonOk } from "@/lib/http";
import { withApiHandler } from "@/lib/route-handler";
import { requireApiAccess } from "@/lib/api-guard";
import { WorkspaceController } from "@/server/controllers/workspace-controller";

export async function GET(req: NextRequest) {
  return withApiHandler(req, async () => {
    const ctx = await requireApiAccess(req);
    const workspace = await WorkspaceController.current(ctx.workspaceId);
    return jsonOk({ data: workspace.memberships });
  });
}

export async function POST(req: NextRequest) {
  return withApiHandler(req, async () => {
    const ctx = await requireApiAccess(req, { roles: [Role.OWNER, Role.ADMIN] });
    const member = await WorkspaceController.addMember(req, ctx.workspaceId, ctx.userId, ctx.role);
    return jsonOk({ data: member }, 201);
  });
}
