import { NextRequest } from "next/server";
import { logger } from "@/lib/logger";
import { fromError } from "@/lib/problem";
import { assertSameOrigin } from "@/lib/http";

type Handler = () => Promise<Response>;

export async function withApiHandler(req: NextRequest, handler: Handler): Promise<Response> {
  try {
    assertSameOrigin(req);
    return await handler();
  } catch (error) {
    logger.error(
      {
        error: error instanceof Error ? error.message : String(error),
        path: req.nextUrl.pathname,
      },
      "api_request_failed",
    );
    return fromError(error, req);
  }
}

