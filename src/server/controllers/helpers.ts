import { NextRequest } from "next/server";

export async function parseBody<T = never>(req: NextRequest): Promise<T> {
  return (await req.json()) as T;
}

export function parseDateFromQuery(value: string | null | undefined): Date | undefined {
  if (!value) {
    return undefined;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

