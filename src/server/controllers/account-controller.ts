import { NextRequest } from "next/server";
import { AccountService } from "@/server/services/account-service";
import { parseBody } from "@/server/controllers/helpers";

export class AccountController {
  static list(req: NextRequest, workspaceId: string) {
    const search = req.nextUrl.searchParams.get("search") ?? undefined;
    return AccountService.list(workspaceId, search);
  }

  static details(workspaceId: string, id: string) {
    return AccountService.getById(workspaceId, id);
  }

  static create(req: NextRequest, workspaceId: string, userId: string) {
    return parseBody(req).then((body) =>
      AccountService.create(workspaceId, userId, body, {
        ipAddress: req.headers.get("x-forwarded-for"),
        userAgent: req.headers.get("user-agent"),
      }),
    );
  }

  static update(req: NextRequest, workspaceId: string, userId: string, id: string) {
    return parseBody(req).then((body) =>
      AccountService.update(workspaceId, userId, id, body, {
        ipAddress: req.headers.get("x-forwarded-for"),
        userAgent: req.headers.get("user-agent"),
      }),
    );
  }

  static remove(req: NextRequest, workspaceId: string, userId: string, id: string) {
    return AccountService.remove(workspaceId, userId, id, {
      ipAddress: req.headers.get("x-forwarded-for"),
      userAgent: req.headers.get("user-agent"),
    });
  }
}
