import { NextRequest } from "next/server";
import { jsonOk } from "@/lib/http";
import { withApiHandler } from "@/lib/route-handler";
import { requireApiAccess } from "@/lib/api-guard";
import { TransactionController } from "@/server/controllers/transaction-controller";

type Params = { params: Promise<{ id: string }> };

export async function PATCH(req: NextRequest, { params }: Params) {
  return withApiHandler(req, async () => {
    const { id } = await params;
    const ctx = await requireApiAccess(req);
    const transaction = await TransactionController.update(req, ctx.workspaceId, ctx.userId, id);
    return jsonOk({ data: transaction });
  });
}

export async function DELETE(req: NextRequest, { params }: Params) {
  return withApiHandler(req, async () => {
    const { id } = await params;
    const ctx = await requireApiAccess(req);
    await TransactionController.remove(req, ctx.workspaceId, ctx.userId, id);
    return jsonOk({ data: { success: true } });
  });
}
