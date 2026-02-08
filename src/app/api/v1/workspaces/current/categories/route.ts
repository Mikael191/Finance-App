import { NextRequest } from "next/server";
import { Role } from "@prisma/client";
import { jsonOk } from "@/lib/http";
import { withApiHandler } from "@/lib/route-handler";
import { requireApiAccess } from "@/lib/api-guard";
import { WorkspaceController } from "@/server/controllers/workspace-controller";

export async function GET(req: NextRequest) {
  return withApiHandler(req, async () => {
    const ctx = await requireApiAccess(req);
    const categories = await WorkspaceController.categories(ctx.workspaceId);
    return jsonOk({ data: categories });
  });
}

export async function POST(req: NextRequest) {
  return withApiHandler(req, async () => {
    const ctx = await requireApiAccess(req, { roles: [Role.OWNER, Role.ADMIN, Role.MEMBER] });
    const category = await WorkspaceController.createCategory(req, ctx.workspaceId, ctx.userId);
    return jsonOk({ data: category }, 201);
  });
}
