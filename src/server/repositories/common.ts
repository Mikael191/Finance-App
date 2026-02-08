import { Prisma } from "@prisma/client";
import { parsePagination, type PaginationQuery } from "@/lib/http";

export function toPrismaPagination(query: PaginationQuery): Pick<Prisma.TransactionFindManyArgs, "skip" | "take"> {
  return {
    skip: query.skip,
    take: query.perPage,
  };
}

export { parsePagination };

