import { NextRequest } from "next/server";
import { parseBody } from "@/server/controllers/helpers";
import { DebtService } from "@/server/services/debt-service";

export class DebtController {
  static list(workspaceId: string) {
    return DebtService.list(workspaceId);
  }

  static create(req: NextRequest, workspaceId: string, userId: string) {
    return parseBody(req).then((body) => DebtService.create(workspaceId, userId, body));
  }

  static addPayment(req: NextRequest, workspaceId: string, userId: string) {
    return parseBody(req).then((body) => DebtService.addPayment(workspaceId, userId, body));
  }
}
