import { NextRequest } from "next/server";
import { parseBody } from "@/server/controllers/helpers";
import { BudgetService } from "@/server/services/budget-service";

export class BudgetController {
  static list(workspaceId: string) {
    return BudgetService.list(workspaceId);
  }

  static create(req: NextRequest, workspaceId: string, userId: string) {
    return parseBody(req).then((body) => BudgetService.create(workspaceId, userId, body));
  }
}
