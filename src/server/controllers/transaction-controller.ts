import { NextRequest } from "next/server";
import { parseBody, parseDateFromQuery } from "@/server/controllers/helpers";
import { TransactionService } from "@/server/services/transaction-service";

export class TransactionController {
  static list(req: NextRequest, workspaceId: string) {
    const page = Number(req.nextUrl.searchParams.get("page") ?? 1);
    const perPage = Number(req.nextUrl.searchParams.get("perPage") ?? 20);
    const search = req.nextUrl.searchParams.get("search") ?? undefined;
    const accountId = req.nextUrl.searchParams.get("accountId") ?? undefined;
    const categoryId = req.nextUrl.searchParams.get("categoryId") ?? undefined;
    const from = parseDateFromQuery(req.nextUrl.searchParams.get("from"));
    const to = parseDateFromQuery(req.nextUrl.searchParams.get("to"));

    return TransactionService.list(workspaceId, {
      page,
      perPage,
      search,
      accountId,
      categoryId,
      from,
      to,
    });
  }

  static create(req: NextRequest, workspaceId: string, userId: string) {
    return parseBody(req).then((body) =>
      TransactionService.create(workspaceId, userId, body, {
        ipAddress: req.headers.get("x-forwarded-for"),
        userAgent: req.headers.get("user-agent"),
      }),
    );
  }

  static update(req: NextRequest, workspaceId: string, userId: string, id: string) {
    return parseBody(req).then((body) =>
      TransactionService.update(workspaceId, userId, id, body, {
        ipAddress: req.headers.get("x-forwarded-for"),
        userAgent: req.headers.get("user-agent"),
      }),
    );
  }

  static remove(req: NextRequest, workspaceId: string, userId: string, id: string) {
    return TransactionService.remove(workspaceId, userId, id, {
      ipAddress: req.headers.get("x-forwarded-for"),
      userAgent: req.headers.get("user-agent"),
    });
  }

  static import(req: NextRequest, workspaceId: string, userId: string) {
    return parseBody(req).then((body) =>
      TransactionService.import(workspaceId, userId, body, {
        ipAddress: req.headers.get("x-forwarded-for"),
        userAgent: req.headers.get("user-agent"),
      }),
    );
  }
}
