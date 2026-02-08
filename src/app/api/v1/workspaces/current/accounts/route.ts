import { NextRequest } from "next/server";
import { jsonOk } from "@/lib/http";
import { withApiHandler } from "@/lib/route-handler";
import { requireApiAccess } from "@/lib/api-guard";
import { AccountController } from "@/server/controllers/account-controller";

export async function GET(req: NextRequest) {
  return withApiHandler(req, async () => {
    const ctx = await requireApiAccess(req);
    const accounts = await AccountController.list(req, ctx.workspaceId);
    return jsonOk({ data: accounts });
  });
}

export async function POST(req: NextRequest) {
  return withApiHandler(req, async () => {
    const ctx = await requireApiAccess(req, { rateLimitKey: "accounts:create", maxRequests: 60 });
    const account = await AccountController.create(req, ctx.workspaceId, ctx.userId);
    return jsonOk({ data: account }, 201);
  });
}
