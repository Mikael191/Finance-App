import { NextRequest } from "next/server";
import { parseBody } from "@/server/controllers/helpers";
import { InvestmentService } from "@/server/services/investment-service";

export class InvestmentController {
  static listAssets(workspaceId: string) {
    return InvestmentService.listAssets(workspaceId);
  }

  static listPositions(workspaceId: string) {
    return InvestmentService.listPositions(workspaceId);
  }

  static createAsset(req: NextRequest, workspaceId: string, userId: string) {
    return parseBody(req).then((body) => InvestmentService.createAsset(workspaceId, userId, body));
  }

  static createTransaction(req: NextRequest, workspaceId: string, userId: string) {
    return parseBody(req).then((body) => InvestmentService.createTransaction(workspaceId, userId, body));
  }
}
