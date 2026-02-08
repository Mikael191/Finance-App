import { NextRequest } from "next/server";
import { AuthController } from "@/server/controllers/auth-controller";
import { withApiHandler } from "@/lib/route-handler";
import { jsonOk, getClientIp } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
import { ApiError } from "@/lib/problem";

export async function POST(req: NextRequest) {
  return withApiHandler(req, async () => {
    const ip = getClientIp(req) ?? "unknown";
    const rl = await enforceRateLimit(`auth:forgot:${ip}`, { max: 30, windowSeconds: 3600 });
    if (!rl.allowed) {
      throw new ApiError({ status: 429, title: "Too many requests" });
    }

    const result = await AuthController.forgotPassword(req);
    return jsonOk({ data: result });
  });
}
