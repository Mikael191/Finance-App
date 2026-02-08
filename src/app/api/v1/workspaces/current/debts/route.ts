import { NextRequest } from "next/server";
import { jsonOk } from "@/lib/http";
import { withApiHandler } from "@/lib/route-handler";
import { requireApiAccess } from "@/lib/api-guard";
import { DebtController } from "@/server/controllers/debt-controller";

export async function GET(req: NextRequest) {
  return withApiHandler(req, async () => {
    const ctx = await requireApiAccess(req);
    const debts = await DebtController.list(ctx.workspaceId);
    return jsonOk({ data: debts });
  });
}

export async function POST(req: NextRequest) {
  return withApiHandler(req, async () => {
    const ctx = await requireApiAccess(req);
    const mode = req.nextUrl.searchParams.get("mode");

    if (mode === "payment") {
      const payment = await DebtController.addPayment(req, ctx.workspaceId, ctx.userId);
      return jsonOk({ data: payment }, 201);
    }

    const debt = await DebtController.create(req, ctx.workspaceId, ctx.userId);
    return jsonOk({ data: debt }, 201);
  });
}
