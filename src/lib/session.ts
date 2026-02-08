import { Role } from "@prisma/client";
import { auth } from "@/auth";
import { ApiError } from "@/lib/problem";

export async function requireSession() {
  const session = await auth();

  if (!session?.user?.id) {
    throw new ApiError({
      status: 401,
      title: "Unauthorized",
      detail: "Session is required",
      type: "https://example.com/problems/unauthorized",
    });
  }

  return session;
}

export async function requireWorkspaceAccess(roles?: Role[]) {
  const session = await requireSession();

  if (!session.user.workspaceId) {
    throw new ApiError({
      status: 403,
      title: "Forbidden",
      detail: "No workspace selected",
      type: "https://example.com/problems/forbidden",
    });
  }

  if (roles && !roles.includes(session.user.role)) {
    throw new ApiError({
      status: 403,
      title: "Forbidden",
      detail: "Insufficient permissions",
      type: "https://example.com/problems/forbidden",
    });
  }

  return {
    userId: session.user.id,
    workspaceId: session.user.workspaceId,
    role: session.user.role,
  };
}

