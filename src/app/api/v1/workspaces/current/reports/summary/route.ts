import { NextRequest } from "next/server";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";
import { jsonOk } from "@/lib/http";
import { withApiHandler } from "@/lib/route-handler";
import { requireApiAccess } from "@/lib/api-guard";
import { ReportController } from "@/server/controllers/report-controller";

export async function GET(req: NextRequest) {
  return withApiHandler(req, async () => {
    const ctx = await requireApiAccess(req);
    const summary = await ReportController.summary(req, ctx.workspaceId);

    const format = req.nextUrl.searchParams.get("format");
    if (format === "csv") {
      const lines = [
        "type,name,amount",
        ...summary.charts.byCategory.map(
          (item) => `category,\"${item.categoryName.replace(/\"/g, '\"\"')}\",${item.amount}`,
        ),
        ...summary.charts.byAccount.map(
          (item) => `account,\"${item.accountName.replace(/\"/g, '\"\"')}\",${item.amount}`,
        ),
      ];

      return new Response(lines.join("\n"), {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="finance-report.csv"',
        },
      });
    }

    if (format === "pdf") {
      const doc = await PDFDocument.create();
      const page = doc.addPage([595, 842]);
      const font = await doc.embedFont(StandardFonts.Helvetica);

      let y = 800;
      page.drawText("Relatorio Financeiro Mensal", {
        x: 40,
        y,
        size: 18,
        font,
        color: rgb(0.1, 0.4, 0.3),
      });

      y -= 28;
      page.drawText(`Receitas: ${summary.kpis.income.toFixed(2)}`, { x: 40, y, size: 12, font });
      y -= 18;
      page.drawText(`Despesas: ${summary.kpis.expense.toFixed(2)}`, { x: 40, y, size: 12, font });
      y -= 18;
      page.drawText(`Fluxo liquido: ${summary.kpis.netCashFlow.toFixed(2)}`, {
        x: 40,
        y,
        size: 12,
        font,
      });

      y -= 30;
      page.drawText("Top categorias:", { x: 40, y, size: 13, font });
      y -= 20;

      summary.charts.byCategory.slice(0, 10).forEach((item) => {
        page.drawText(`- ${item.categoryName}: ${item.amount.toFixed(2)}`, {
          x: 50,
          y,
          size: 11,
          font,
        });
        y -= 16;
      });

      const pdfBytes = await doc.save();
      const pdfBuffer = Buffer.from(pdfBytes);
      return new Response(pdfBuffer, {
        status: 200,
        headers: {
          "Content-Type": "application/pdf",
          "Content-Disposition": 'attachment; filename="finance-report.pdf"',
        },
      });
    }

    return jsonOk({ data: summary });
  });
}
