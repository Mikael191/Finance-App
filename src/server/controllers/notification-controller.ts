import { NextRequest } from "next/server";
import { parseBody } from "@/server/controllers/helpers";
import { NotificationService } from "@/server/services/notification-service";

export class NotificationController {
  static list(workspaceId: string, userId: string) {
    return NotificationService.list(workspaceId, userId);
  }

  static markAsRead(workspaceId: string, userId: string, id: string) {
    return NotificationService.markAsRead(workspaceId, userId, id);
  }

  static updatePreferences(req: NextRequest, workspaceId: string, userId: string) {
    return parseBody(req).then((body) => NotificationService.upsertPreference(workspaceId, userId, body));
  }
}
