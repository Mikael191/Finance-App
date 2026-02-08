import { NextRequest } from "next/server";
import { parseBody } from "@/server/controllers/helpers";
import { GoalService } from "@/server/services/goal-service";

export class GoalController {
  static list(workspaceId: string) {
    return GoalService.list(workspaceId);
  }

  static create(req: NextRequest, workspaceId: string, userId: string) {
    return parseBody(req).then((body) => GoalService.create(workspaceId, userId, body));
  }

  static addContribution(req: NextRequest, workspaceId: string, userId: string) {
    return parseBody(req).then((body) => GoalService.addContribution(workspaceId, userId, body));
  }
}
