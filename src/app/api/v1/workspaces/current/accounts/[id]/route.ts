import { NextRequest } from "next/server";
import { jsonOk } from "@/lib/http";
import { withApiHandler } from "@/lib/route-handler";
import { requireApiAccess } from "@/lib/api-guard";
import { AccountController } from "@/server/controllers/account-controller";

type Params = { params: Promise<{ id: string }> };

export async function GET(req: NextRequest, { params }: Params) {
  return withApiHandler(req, async () => {
    const { id } = await params;
    const ctx = await requireApiAccess(req);
    const account = await AccountController.details(ctx.workspaceId, id);
    return jsonOk({ data: account });
  });
}

export async function PATCH(req: NextRequest, { params }: Params) {
  return withApiHandler(req, async () => {
    const { id } = await params;
    const ctx = await requireApiAccess(req);
    const account = await AccountController.update(req, ctx.workspaceId, ctx.userId, id);
    return jsonOk({ data: account });
  });
}

export async function DELETE(req: NextRequest, { params }: Params) {
  return withApiHandler(req, async () => {
    const { id } = await params;
    const ctx = await requireApiAccess(req);
    await AccountController.remove(req, ctx.workspaceId, ctx.userId, id);
    return jsonOk({ data: { success: true } });
  });
}
