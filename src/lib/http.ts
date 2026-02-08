import { NextRequest } from "next/server";

export type PaginationQuery = {
  page: number;
  perPage: number;
  skip: number;
  search?: string;
  sortBy?: string;
  sortOrder: "asc" | "desc";
};

export function parsePagination(req: NextRequest): PaginationQuery {
  const params = req.nextUrl.searchParams;
  const page = Math.max(1, Number(params.get("page") ?? 1));
  const perPage = Math.min(100, Math.max(1, Number(params.get("perPage") ?? 20)));
  const search = params.get("search")?.trim() || undefined;
  const sortBy = params.get("sortBy") ?? undefined;
  const sortOrder = params.get("sortOrder") === "asc" ? "asc" : "desc";

  return {
    page,
    perPage,
    skip: (page - 1) * perPage,
    search,
    sortBy,
    sortOrder,
  };
}

export function jsonOk<T>(data: T, status = 200): Response {
  return Response.json(data, { status });
}

export function getClientIp(req: NextRequest): string | null {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
}

export function assertSameOrigin(req: NextRequest): void {
  if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
    const origin = req.headers.get("origin");
    const host = req.headers.get("host");
    if (origin && host && !origin.includes(host)) {
      throw new Error("Invalid request origin");
    }
  }
}

