import { NextRequest } from "next/server";
import { parseBody } from "@/server/controllers/helpers";
import { SubscriptionService } from "@/server/services/subscription-service";

export class SubscriptionController {
  static list(workspaceId: string) {
    return SubscriptionService.list(workspaceId);
  }

  static create(req: NextRequest, workspaceId: string, userId: string) {
    return parseBody(req).then((body) => SubscriptionService.create(workspaceId, userId, body));
  }
}
