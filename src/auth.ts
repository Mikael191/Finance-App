import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import type { Provider } from "next-auth/providers";
import Google from "next-auth/providers/google";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { encrypt, verifyPassword } from "@/lib/security";
import { slugify } from "@/lib/utils";
import { z } from "zod";

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

const providers: Provider[] = [
  Credentials({
    name: "Credentials",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
    },
    async authorize(rawCredentials) {
      const parsed = credentialsSchema.safeParse(rawCredentials);
      if (!parsed.success) {
        return null;
      }

      const user = await prisma.user.findUnique({
        where: { email: parsed.data.email.toLowerCase() },
      });

      if (!user || !user.passwordHash || !user.isActive || user.deletedAt) {
        return null;
      }

      const isValid = await verifyPassword(parsed.data.password, user.passwordHash);
      if (!isValid || !user.emailVerifiedAt) {
        return null;
      }

      return {
        id: user.id,
        email: user.email,
        name: user.name,
        image: user.avatarUrl ?? undefined,
      };
    },
  }),
];

if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) {
  providers.push(
    Google({
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
      allowDangerousEmailAccountLinking: false,
    }),
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: {
    strategy: "jwt",
  },
  providers,
  pages: {
    signIn: "/login",
  },
  callbacks: {
    async signIn({ user, account, profile }) {
      if (!user.email) {
        return false;
      }

      const email = user.email.toLowerCase();

      let appUser = await prisma.user.findUnique({ where: { email } });

      if (!appUser) {
        appUser = await prisma.user.create({
          data: {
            email,
            name: user.name || profile?.name || email.split("@")[0],
            avatarUrl: user.image || null,
            emailVerifiedAt: new Date(),
          },
        });

        const workspace = await prisma.workspace.create({
          data: {
            name: `${appUser.name.split(" ")[0]} Workspace`,
            slug: `${slugify(appUser.name)}-${Date.now().toString().slice(-6)}`,
            ownerId: appUser.id,
            memberships: {
              create: {
                userId: appUser.id,
                role: Role.OWNER,
                canManageMembers: true,
                canEdit: true,
                canRead: true,
              },
            },
          },
        });

        await prisma.notificationPreference.create({
          data: {
            workspaceId: workspace.id,
            userId: appUser.id,
          },
        });
      }

      if (account && account.provider !== "credentials") {
        await prisma.authProviderAccount.upsert({
          where: {
            provider_providerAccountId: {
              provider: account.provider,
              providerAccountId: account.providerAccountId,
            },
          },
          create: {
            userId: appUser.id,
            provider: account.provider,
            providerAccountId: account.providerAccountId,
            accessTokenEncrypted: account.access_token ? encrypt(account.access_token) : null,
            refreshTokenEncrypted: account.refresh_token ? encrypt(account.refresh_token) : null,
            expiresAt: account.expires_at,
            scope: account.scope,
            tokenType: account.token_type,
          },
          update: {
            accessTokenEncrypted: account.access_token ? encrypt(account.access_token) : null,
            refreshTokenEncrypted: account.refresh_token ? encrypt(account.refresh_token) : null,
            expiresAt: account.expires_at,
            scope: account.scope,
            tokenType: account.token_type,
          },
        });
      }

      (user as { id?: string }).id = appUser.id;
      return true;
    },
    async jwt({ token, user, trigger }) {
      if ((trigger === "signIn" || !token.userId) && (user?.id || token.email)) {
        const where = user?.id
          ? { id: user.id as string }
          : token.email
            ? { email: token.email as string }
            : null;

        if (!where) {
          return token;
        }

        const appUser = await prisma.user.findUnique({
          where,
          include: {
            memberships: {
              where: {
                workspace: {
                  deletedAt: null,
                },
              },
              orderBy: [{ role: "asc" }, { createdAt: "asc" }],
            },
          },
        });

        if (appUser) {
          token.userId = appUser.id;
          token.workspaceId = appUser.memberships[0]?.workspaceId ?? null;
          token.role = appUser.memberships[0]?.role ?? Role.MEMBER;
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = (token.userId as string) ?? "";
        session.user.workspaceId = (token.workspaceId as string) ?? "";
        session.user.role = (token.role as Role) ?? Role.MEMBER;
      }
      return session;
    },
  },
  secret: env.NEXTAUTH_SECRET,
  trustHost: true,
});





