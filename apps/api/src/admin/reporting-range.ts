import { BadRequestException } from "@nestjs/common";
export const REPORT_TZ = "Asia/Ho_Chi_Minh";
export const granularities = [
  "auto",
  "minute",
  "hour",
  "day",
  "week",
  "month",
  "quarter",
  "year",
] as const;
export type ReportingRange = { start: Date; endExclusive: Date };
const day = 86400000,
  offset = 7 * 3600000;
export function parseReportTime(value: string, end = false): Date {
  // Calendar dates remain compatible with the original reporting API.
  const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value);
  const match =
    /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2}):(\d{2})(Z|[+-]\d{2}:\d{2})$/.exec(
      value,
    );
  if (!dateOnly && !match)
    throw new BadRequestException("Cần ngày giờ đến giây và múi giờ.");
  const calendar = dateOnly ? value : match![1];
  const calendarDate = new Date(calendar + "T00:00:00Z");
  if (
    calendar.startsWith("0000-") ||
    !Number.isFinite(calendarDate.getTime()) ||
    calendarDate.toISOString().slice(0, 10) !== calendar
  )
    throw new BadRequestException("Ngày không hợp lệ.");
  if (match && (+match[2] > 23 || +match[3] > 59 || +match[4] > 59))
    throw new BadRequestException("Giờ không hợp lệ.");
  const result = new Date(dateOnly ? value + "T00:00:00+07:00" : value);
  if (!Number.isFinite(result.getTime()))
    throw new BadRequestException("Ngày giờ không hợp lệ.");
  return new Date(result.getTime() + (end ? (dateOnly ? day : 1000) : 0));
}
export function resolveReportRange(
  input: { from?: string; to?: string; period?: string; tz?: string },
  now = new Date(),
): ReportingRange {
  if (input.tz && input.tz !== REPORT_TZ)
    throw new BadRequestException(
      "Báo cáo hiện hỗ trợ múi giờ Asia/Ho_Chi_Minh.",
    );
  if (input.from || input.to) {
    if (!input.from || !input.to)
      throw new BadRequestException("Cần đủ thời điểm bắt đầu và kết thúc.");
    const start = parseReportTime(input.from),
      endExclusive = parseReportTime(input.to, true);
    if (start >= endExclusive)
      throw new BadRequestException("Khoảng thời gian không hợp lệ.");
    return { start, endExclusive };
  }
  const local = new Date(now.getTime() + offset),
    y = local.getUTCFullYear(),
    m = local.getUTCMonth(),
    d = local.getUTCDate();
  const midnight = Date.UTC(y, m, d) - offset;
  const boundary = (year: number, month: number, date = 1) =>
    Date.UTC(year, month, date) - offset;
  let start = midnight,
    endExclusive = Math.floor(now.getTime() / 1000) * 1000 + 1000;
  const period = input.period ?? "30d";
  const rolling: Record<string, number> = {
    "15m": 15 * 60000,
    "30m": 30 * 60000,
    "1h": 3600000,
    "6h": 6 * 3600000,
    "12h": 12 * 3600000,
    "24h": day,
  };
  if (rolling[period]) start = endExclusive - rolling[period];
  else if (period === "yesterday") {
    start = midnight - day;
    endExclusive = midnight;
  } else if (period === "7d") start = midnight - 6 * day;
  else if (period === "30d") start = midnight - 29 * day;
  else if (period === "thisWeek" || period === "lastWeek") {
    start = midnight - ((local.getUTCDay() + 6) % 7) * day;
    if (period === "lastWeek") {
      endExclusive = start;
      start -= 7 * day;
    }
  } else if (period === "thisMonth") start = boundary(y, m);
  else if (period === "lastMonth") {
    start = boundary(y, m - 1);
    endExclusive = boundary(y, m);
  } else if (period === "thisQuarter")
    start = boundary(y, Math.floor(m / 3) * 3);
  else if (period === "lastQuarter") {
    endExclusive = boundary(y, Math.floor(m / 3) * 3);
    start = boundary(y, Math.floor(m / 3) * 3 - 3);
  } else if (period === "thisYear") start = boundary(y, 0);
  else if (period === "lastYear") {
    start = boundary(y - 1, 0);
    endExclusive = boundary(y, 0);
  } else if (period === "all")
    start = new Date("0001-01-01T00:00:00Z").getTime();
  else if (period !== "today")
    throw new BadRequestException("Khoảng báo cáo không hợp lệ.");
  return { start: new Date(start), endExclusive: new Date(endExclusive) };
}
// Month/year shifts clamp each endpoint to the final day of its destination month.
export function shiftCalendar(date: Date, months: number): Date {
  const local = new Date(date.getTime() + offset),
    originalDay = local.getUTCDate();
  local.setUTCDate(1);
  local.setUTCMonth(local.getUTCMonth() + months);
  const lastDay = new Date(
    Date.UTC(local.getUTCFullYear(), local.getUTCMonth() + 1, 0),
  ).getUTCDate();
  local.setUTCDate(Math.min(originalDay, lastDay));
  return new Date(local.getTime() - offset);
}
export function comparisonRange(
  range: ReportingRange,
  mode: string,
  from?: string,
  to?: string,
): ReportingRange | null {
  if (mode === "none") return null;
  const supported = (value: ReportingRange) =>
    value.start.getUTCFullYear() >= 1 ? value : null;
  if (mode === "custom")
    return resolveReportRange({ from, to, period: "custom" });
  if (mode === "month" || mode === "year")
    return supported({
      start: shiftCalendar(range.start, mode === "year" ? -12 : -1),
      endExclusive: new Date(
        shiftCalendar(
          new Date(range.endExclusive.getTime() - 1000),
          mode === "year" ? -12 : -1,
        ).getTime() + 1000,
      ),
    });
  const distance =
    mode === "previous"
      ? range.endExclusive.getTime() - range.start.getTime()
      : mode === "yesterday"
        ? day
        : mode === "week"
          ? 7 * day
          : NaN;
  if (!Number.isFinite(distance))
    throw new BadRequestException("Kỳ so sánh không hợp lệ.");
  return supported({
    start: new Date(range.start.getTime() - distance),
    endExclusive: new Date(range.endExclusive.getTime() - distance),
  });
}
export function chartResolution(range: ReportingRange, requested = "auto") {
  if (!(granularities as readonly string[]).includes(requested))
    throw new BadRequestException("Độ phân giải không hợp lệ.");
  const duration = range.endExclusive.getTime() - range.start.getTime();
  const auto =
    duration <= 3600000
      ? "minute"
      : duration <= 2 * day
        ? "hour"
        : duration <= 90 * day
          ? "day"
          : duration <= 730 * day
            ? "month"
            : "year";
  const unit = requested === "auto" ? auto : requested;
  const sizes: Record<string, number> = {
    minute: 60000,
    hour: 3600000,
    day,
    week: 7 * day,
    month: 28 * day,
    quarter: 90 * day,
    year: 365 * day,
  };
  // Refuse an excessive requested resolution explicitly; never sample financial totals.
  if (duration / sizes[unit] > 5000)
    throw new BadRequestException({
      code: "REPORT_RESOLUTION_TOO_FINE",
      messageKey: "report.choose_coarser_resolution",
    });
  return unit;
}
