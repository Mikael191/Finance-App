import { NextRequest } from "next/server";
import { parseDateFromQuery } from "@/server/controllers/helpers";
import { ReportService } from "@/server/services/report-service";

export class ReportController {
  static summary(req: NextRequest, workspaceId: string) {
    const from = parseDateFromQuery(req.nextUrl.searchParams.get("from"));
    const to = parseDateFromQuery(req.nextUrl.searchParams.get("to"));
    return ReportService.summary(workspaceId, from, to);
  }
}
