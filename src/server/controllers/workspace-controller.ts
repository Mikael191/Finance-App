import { NextRequest } from "next/server";
import { parseBody } from "@/server/controllers/helpers";
import { WorkspaceService } from "@/server/services/workspace-service";
import { Role } from "@prisma/client";

export class WorkspaceController {
  static current(workspaceId: string) {
    return WorkspaceService.getCurrent(workspaceId);
  }

  static addMember(req: NextRequest, workspaceId: string, userId: string, role: Role) {
    return parseBody(req).then((body) => WorkspaceService.addMember(workspaceId, userId, role, body));
  }

  static categories(workspaceId: string) {
    return WorkspaceService.listCategories(workspaceId);
  }

  static createCategory(req: NextRequest, workspaceId: string, userId: string) {
    return parseBody(req).then((body) => WorkspaceService.createCategory(workspaceId, userId, body));
  }

  static rules(workspaceId: string) {
    return WorkspaceService.listRules(workspaceId);
  }

  static createRule(req: NextRequest, workspaceId: string, userId: string) {
    return parseBody(req).then((body) => WorkspaceService.createRule(workspaceId, userId, body));
  }
}
