import { NextRequest } from "next/server";

export type ProblemDetails = {
  type: string;
  title: string;
  status: number;
  detail?: string;
  instance?: string;
  errors?: Record<string, string[]>;
};

export class ApiError extends Error {
  public status: number;
  public type: string;
  public errors?: Record<string, string[]>;

  constructor({
    status,
    title,
    detail,
    type = "about:blank",
    errors,
  }: {
    status: number;
    title: string;
    detail?: string;
    type?: string;
    errors?: Record<string, string[]>;
  }) {
    super(detail ?? title);
    this.name = "ApiError";
    this.status = status;
    this.type = type;
    this.errors = errors;
  }
}

export function problemResponse(problem: ProblemDetails): Response {
  return Response.json(problem, {
    status: problem.status,
    headers: {
      "Content-Type": "application/problem+json",
    },
  });
}

export function fromError(error: unknown, req?: NextRequest): Response {
  if (error instanceof ApiError) {
    return problemResponse({
      type: error.type,
      title: error.message,
      status: error.status,
      detail: error.message,
      instance: req?.nextUrl.pathname,
      errors: error.errors,
    });
  }

  const detail = error instanceof Error ? error.message : "Unexpected error";
  return problemResponse({
    type: "https://example.com/problems/internal-server-error",
    title: "Internal Server Error",
    status: 500,
    detail,
    instance: req?.nextUrl.pathname,
  });
}

