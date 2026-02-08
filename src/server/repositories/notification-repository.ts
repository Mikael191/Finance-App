import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";

export class NotificationRepository {
  static findMany(workspaceId: string, userId: string) {
    return prisma.notification.findMany({
      where: {
        workspaceId,
        userId,
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
  }

  static markAsRead(workspaceId: string, userId: string, id: string) {
    return prisma.notification.updateMany({
      where: {
        id,
        workspaceId,
        userId,
      },
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });
  }

  static upsertPreference(data: Prisma.NotificationPreferenceUncheckedCreateInput) {
    return prisma.notificationPreference.upsert({
      where: {
        workspaceId_userId: {
          workspaceId: data.workspaceId,
          userId: data.userId,
        },
      },
      update: data,
      create: data,
    });
  }
}

