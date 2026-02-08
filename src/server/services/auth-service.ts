import { Role } from "@prisma/client";
import { prisma } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import { ApiError } from "@/lib/problem";
import { generateToken, hashPassword } from "@/lib/security";
import { slugify } from "@/lib/utils";
import {
  forgotPasswordSchema,
  registerSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from "@/server/schemas/auth";
import { z } from "zod";

export class AuthService {
  static async register(rawInput: z.infer<typeof registerSchema>) {
    const input = registerSchema.parse(rawInput);
    const email = input.email.toLowerCase();

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ApiError({
        status: 409,
        title: "User already exists",
      });
    }

    const passwordHash = await hashPassword(input.password);

    const user = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          name: input.name,
          email,
          passwordHash,
          emailVerifiedAt: process.env.NODE_ENV !== "production" ? new Date() : undefined,
        },
      });

      const workspace = await tx.workspace.create({
        data: {
          name: input.workspaceName ?? `${input.name} Workspace`,
          slug: `${slugify(input.workspaceName ?? input.name)}-${Date.now().toString().slice(-6)}`,
          ownerId: createdUser.id,
          memberships: {
            create: {
              userId: createdUser.id,
              role: Role.OWNER,
              canRead: true,
              canEdit: true,
              canManageMembers: true,
            },
          },
        },
      });

      await tx.notificationPreference.create({
        data: {
          workspaceId: workspace.id,
          userId: createdUser.id,
        },
      });

      return createdUser;
    });

    const token = generateToken();
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24);

    await prisma.emailVerificationToken.create({
      data: {
        userId: user.id,
        token,
        expiresAt,
      },
    });

    const verificationUrl = `${process.env.APP_URL ?? "http://localhost:3000"}/api/v1/auth/verify-email?token=${token}`;

    await sendEmail({
      to: email,
      subject: "Confirme seu email",
      html: `<p>Bem-vindo! Clique para confirmar seu email: <a href="${verificationUrl}">Confirmar email</a></p>`,
    });

    return {
      id: user.id,
      email: user.email,
      name: user.name,
    };
  }

  static async forgotPassword(rawInput: z.infer<typeof forgotPasswordSchema>) {
    const input = forgotPasswordSchema.parse(rawInput);
    const user = await prisma.user.findUnique({
      where: {
        email: input.email.toLowerCase(),
      },
    });

    if (!user) {
      return {
        success: true,
      };
    }

    const token = generateToken();
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60);

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        token,
        expiresAt,
      },
    });

    const resetUrl = `${process.env.APP_URL ?? "http://localhost:3000"}/reset-password?token=${token}`;

    await sendEmail({
      to: user.email,
      subject: "Reset de senha",
      html: `<p>Clique para redefinir sua senha: <a href="${resetUrl}">Redefinir senha</a></p>`,
    });

    return {
      success: true,
    };
  }

  static async resetPassword(rawInput: z.infer<typeof resetPasswordSchema>) {
    const input = resetPasswordSchema.parse(rawInput);

    const tokenRecord = await prisma.passwordResetToken.findUnique({
      where: {
        token: input.token,
      },
      include: {
        user: true,
      },
    });

    if (!tokenRecord || tokenRecord.usedAt || tokenRecord.expiresAt < new Date()) {
      throw new ApiError({
        status: 400,
        title: "Invalid or expired reset token",
      });
    }

    const passwordHash = await hashPassword(input.password);

    await prisma.$transaction([
      prisma.user.update({
        where: {
          id: tokenRecord.userId,
        },
        data: {
          passwordHash,
          emailVerifiedAt: process.env.NODE_ENV !== "production" ? new Date() : undefined,
        },
      }),
      prisma.passwordResetToken.update({
        where: {
          id: tokenRecord.id,
        },
        data: {
          usedAt: new Date(),
        },
      }),
    ]);

    return { success: true };
  }

  static async verifyEmail(rawInput: z.infer<typeof verifyEmailSchema>) {
    const input = verifyEmailSchema.parse(rawInput);

    const tokenRecord = await prisma.emailVerificationToken.findUnique({
      where: {
        token: input.token,
      },
    });

    if (!tokenRecord || tokenRecord.usedAt || tokenRecord.expiresAt < new Date()) {
      throw new ApiError({
        status: 400,
        title: "Invalid or expired verification token",
      });
    }

    await prisma.$transaction([
      prisma.user.update({
        where: {
          id: tokenRecord.userId,
        },
        data: {
          emailVerifiedAt: new Date(),
        },
      }),
      prisma.emailVerificationToken.update({
        where: {
          id: tokenRecord.id,
        },
        data: {
          usedAt: new Date(),
        },
      }),
    ]);

    return { success: true };
  }
}

