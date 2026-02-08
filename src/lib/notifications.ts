import { NotificationChannel, NotificationType, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { sendEmail } from "@/lib/email";

export async function createInAppNotification(input: {
  workspaceId: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  data?: Record<string, unknown>;
}): Promise<void> {
  await prisma.notification.create({
    data: {
      workspaceId: input.workspaceId,
      userId: input.userId,
      type: input.type,
      channel: NotificationChannel.IN_APP,
      title: input.title,
      body: input.body,
      data: input.data as Prisma.InputJsonValue | undefined,
    },
  });
}

export async function createEmailNotification(input: {
  workspaceId: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  email: string;
}): Promise<void> {
  await prisma.notification.create({
    data: {
      workspaceId: input.workspaceId,
      userId: input.userId,
      type: input.type,
      channel: NotificationChannel.EMAIL,
      title: input.title,
      body: input.body,
      sentAt: new Date(),
    },
  });

  await sendEmail({
    to: input.email,
    subject: input.title,
    html: `<p>${input.body}</p>`,
  });
}

