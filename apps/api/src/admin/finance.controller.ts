import { Controller, Get, Header, Query, Res } from "@nestjs/common";
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from "class-validator";
import { Type } from "class-transformer";
import { UserRole } from "@prisma/client";
import type { Response } from "express";
import * as ExcelJS from "exceljs";
import { Roles } from "../auth/roles.decorator";
import { FinanceService } from "./finance.service";
import { BusinessReportService } from "./business-report.service";
import { REPORT_TZ, resolveReportRange } from "./reporting-range";

export class FinanceQuery {
  @IsOptional() @IsString() @MaxLength(40) from?: string;
  @IsOptional() @IsString() @MaxLength(40) to?: string;
  @IsOptional() @IsString() @MaxLength(7) month?: string;
  @IsOptional() @IsString() @MaxLength(20) period?: string;
  @IsOptional() @IsIn([REPORT_TZ]) tz?: string;
  @IsOptional() @IsIn(["cohort", "events"]) basis?: string;
  @IsOptional()
  @IsIn(["auto", "minute", "hour", "day", "week", "month", "quarter", "year"])
  granularity?: string;
  @IsOptional()
  @IsIn(["none", "previous", "yesterday", "week", "month", "year", "custom"])
  compare?: string;
  @IsOptional() @IsString() @MaxLength(40) compareFrom?: string;
  @IsOptional() @IsString() @MaxLength(40) compareTo?: string;
  @IsOptional()
  @IsIn([
    "orders",
    "revenue",
    "profit",
    "refunds",
    "deposits",
    "bonuses",
    "transactions",
    "completed",
  ])
  kind?: string;
  @IsOptional() @IsString() @MaxLength(100) serviceId?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @IsIn(["at", "amount"]) sort?: string;
  @IsOptional() @IsIn(["asc", "desc"]) direction?: string;
  @IsOptional() @IsIn(["csv", "xlsx"]) format?: string;
  @IsOptional()
  @IsIn(["summary", "details", "services", "supplier", "reconciliation"])
  view?: string;
}
export function csvCell(value: unknown) {
  let text =
    value instanceof Date
      ? value.toISOString()
      : value == null
        ? ""
        : String(value);
  if (
    typeof value === "string" &&
    /^[\s]*[=+@\-]/.test(text) &&
    !/^[-+]?\d+(\.\d+)?$/.test(text)
  )
    text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
}
@Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
@Controller("admin/finance")
export class FinanceController {
  constructor(
    private readonly finance: FinanceService,
    private readonly reports: BusinessReportService,
  ) {}
  @Get("overview") @Header("Cache-Control", "no-store") async overview(
    @Query() q: FinanceQuery,
  ) {
    return {
      success: true,
      data: await this.finance.overview(
        q.period ?? "30d",
        q.from,
        q.to,
        q.month,
      ),
    };
  }
  @Get("report") @Header("Cache-Control", "no-store") async report(
    @Query() q: FinanceQuery,
  ) {
    return { success: true, data: await this.reports.overview(q) };
  }
  @Get("details") @Header("Cache-Control", "no-store") async details(
    @Query() q: FinanceQuery,
  ) {
    return { success: true, data: await this.reports.details(q) };
  }
  @Get("export") async export(
    @Query() q: FinanceQuery,
    @Res() response: Response,
  ) {
    const range = resolveReportRange(q),
      format = q.format ?? "csv",
      view = q.view ?? "summary";
    const metadata = {
      from: range.start.toISOString(),
      to: new Date(range.endExclusive.getTime() - 1000).toISOString(),
      endExclusive: range.endExclusive.toISOString(),
      timezone: REPORT_TZ,
      currency: "VND",
      basis: q.basis ?? "cohort",
      generatedAt: new Date().toISOString(),
      filters: JSON.stringify(q),
      revenueDefinition:
        q.basis === "events"
          ? "Ghi nhận thu ví khi đơn kết thúc lần đầu; hoàn sau kết thúc ghi âm theo ngày hoàn."
          : "Thu ví trừ hoàn của đơn tạo trong kỳ, theo trạng thái hiện tại.",
      costDefinition:
        "Giá vốn chốt, chưa đối soát hoàn vốn site mẹ. Không phải lãi ròng.",
      balanceDefinition:
        "Số dư lịch sử chỉ có khi sổ ví khớp số dư hiện tại. Site mẹ chỉ có số dư hiện tại.",
    };
    response.setHeader(
      "Content-Type",
      format === "csv"
        ? "text/csv; charset=utf-8"
        : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    response.setHeader(
      "Content-Disposition",
      `attachment; filename="finance-${view}-${new Date().toISOString().slice(0, 10)}.${format}"`,
    );
    response.setHeader("Cache-Control", "no-store");
    try {
      if (format === "xlsx") {
        const book = new ExcelJS.stream.xlsx.WorkbookWriter({
          stream: response,
          useStyles: false,
          useSharedStrings: false,
        });
        const meta = book.addWorksheet("Phạm vi");
        for (const [key, value] of Object.entries(metadata))
          meta.addRow([key, value]).commit();
        meta.commit();
        const sheet = book.addWorksheet("Báo cáo");
        let keys: string[] = [];
        await this.reports.exportRows(q, view, async (row) => {
          if (response.destroyed) throw new Error("Export disconnected");
          if (!keys.length) {
            keys = Object.keys(row);
            sheet.addRow(keys).commit();
          }
          sheet
            .addRow(
              keys.map((key) =>
                row[key] instanceof Date
                  ? (row[key] as Date).toISOString()
                  : (row[key] ?? ""),
              ),
            )
            .commit();
        });
        sheet.commit();
        await book.commit();
      } else {
        const write = async (values: unknown[]) => {
          if (response.destroyed) throw new Error("Export disconnected");
          if (!response.write(values.map(csvCell).join(",") + "\r\n"))
            await new Promise<void>((resolve, reject) => {
              const cleanup = () => {
                response.off("drain", drain);
                response.off("close", close);
                response.off("error", fail);
              };
              const drain = () => {
                cleanup();
                resolve();
              };
              const fail = (error: Error) => {
                cleanup();
                reject(error);
              };
              const close = () => fail(new Error("Export disconnected"));
              response.once("drain", drain);
              response.once("close", close);
              response.once("error", fail);
            });
        };
        response.write("\uFEFF");
        for (const [key, value] of Object.entries(metadata))
          await write([key, value]);
        await write([]);
        let keys: string[] = [];
        await this.reports.exportRows(q, view, async (row) => {
          if (!keys.length) {
            keys = Object.keys(row);
            await write(keys);
          }
          await write(keys.map((key) => row[key]));
        });
        response.end();
      }
    } catch (error) {
      response.destroy(
        error instanceof Error ? error : new Error("Export failed"),
      );
    }
  }
}
