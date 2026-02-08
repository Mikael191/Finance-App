import { z } from "zod";
import { NotificationRepository } from "@/server/repositories/notification-repository";

const notificationPreferenceSchema = z.object({
  emailEnabled: z.boolean().default(true),
  inAppEnabled: z.boolean().default(true),
  budgetAlerts: z.boolean().default(true),
  dueReminders: z.boolean().default(true),
  weeklySummary: z.boolean().default(true),
  quietStart: z.string().optional(),
  quietEnd: z.string().optional(),
});

export class NotificationService {
  static list(workspaceId: string, userId: string) {
    return NotificationRepository.findMany(workspaceId, userId);
  }

  static markAsRead(workspaceId: string, userId: string, id: string) {
    return NotificationRepository.markAsRead(workspaceId, userId, id);
  }

  static upsertPreference(workspaceId: string, userId: string, rawInput: z.infer<typeof notificationPreferenceSchema>) {
    const input = notificationPreferenceSchema.parse(rawInput);

    return NotificationRepository.upsertPreference({
      workspaceId,
      userId,
      ...input,
    });
  }
}
