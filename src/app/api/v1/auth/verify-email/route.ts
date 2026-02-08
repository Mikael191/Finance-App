import { NextRequest } from "next/server";
import { AuthController } from "@/server/controllers/auth-controller";
import { withApiHandler } from "@/lib/route-handler";
import { jsonOk } from "@/lib/http";

export async function GET(req: NextRequest) {
  return withApiHandler(req, async () => {
    const result = await AuthController.verifyEmail(req);
    return jsonOk({ data: result });
  });
}

export async function POST(req: NextRequest) {
  return withApiHandler(req, async () => {
    const result = await AuthController.verifyEmail(req);
    return jsonOk({ data: result });
  });
}
