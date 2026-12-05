export const REPORT_TZ = "Asia/Ho_Chi_Minh";
export type ReportingFilter = {
  from: string;
  to: string;
  tz: string;
  basis: string;
  granularity: string;
  compare: string;
  compareFrom: string;
  compareTo: string;
};
export const presets = [
  ["today", "Hôm nay"],
  ["yesterday", "Hôm qua"],
  ["15m", "15 phút qua"],
  ["30m", "30 phút qua"],
  ["1h", "1 giờ qua"],
  ["6h", "6 giờ qua"],
  ["12h", "12 giờ qua"],
  ["24h", "24 giờ qua"],
  ["7d", "7 ngày qua"],
  ["30d", "30 ngày qua"],
  ["thisWeek", "Tuần này"],
  ["lastWeek", "Tuần trước"],
  ["thisMonth", "Tháng này"],
  ["lastMonth", "Tháng trước"],
  ["thisQuarter", "Quý này"],
  ["lastQuarter", "Quý trước"],
  ["thisYear", "Năm này"],
  ["lastYear", "Năm trước"],
  ["all", "Toàn thời gian"],
] as const;
export const localTime = (value: string | Date) => {
  const date = new Date(value);
  return Number.isFinite(date.getTime())
    ? new Date(date.getTime() + 7 * 3600000).toISOString().slice(0, 19)
    : "";
};
export const timestamp = (local: string) =>
  local.length === 16 ? local + ":00+07:00" : local + "+07:00";
export const displayTime = (value: string) =>
  new Date(value).getUTCFullYear() <= 1
    ? "Toàn bộ lịch sử"
    : new Date(value).toLocaleString("vi-VN", {
        timeZone: REPORT_TZ,
        hour12: false,
      });
export function presetRange(key: string, now = new Date()) {
  const offset = 7 * 3600000,
    day = 86400000,
    vn = new Date(now.getTime() + offset),
    y = vn.getUTCFullYear(),
    m = vn.getUTCMonth(),
    d = vn.getUTCDate();
  const boundary = (year: number, month: number, date = 1) =>
    Date.UTC(year, month, date) - offset;
  let start = boundary(y, m, d),
    end = Math.floor(now.getTime() / 1000) * 1000;
  const rolling: Record<string, number> = {
    "15m": 15 * 60000,
    "30m": 30 * 60000,
    "1h": 3600000,
    "6h": 6 * 3600000,
    "12h": 12 * 3600000,
    "24h": day,
  };
  if (rolling[key]) start = end + 1000 - rolling[key];
  else if (key === "yesterday") {
    end = start - 1000;
    start -= day;
  } else if (key === "7d") start -= 6 * day;
  else if (key === "30d") start -= 29 * day;
  else if (key === "thisWeek" || key === "lastWeek") {
    start -= ((vn.getUTCDay() + 6) % 7) * day;
    if (key === "lastWeek") {
      end = start - 1000;
      start -= 7 * day;
    }
  } else if (key === "thisMonth") start = boundary(y, m);
  else if (key === "lastMonth") {
    start = boundary(y, m - 1);
    end = boundary(y, m) - 1000;
  } else if (key === "thisQuarter") start = boundary(y, Math.floor(m / 3) * 3);
  else if (key === "lastQuarter") {
    start = boundary(y, Math.floor(m / 3) * 3 - 3);
    end = boundary(y, Math.floor(m / 3) * 3) - 1000;
  } else if (key === "thisYear") start = boundary(y, 0);
  else if (key === "lastYear") {
    start = boundary(y - 1, 0);
    end = boundary(y, 0) - 1000;
  }
  if (key === "all")
    return {
      from: "0001-01-01T07:00:00+07:00",
      to: timestamp(localTime(new Date(end))),
    };
  return {
    from: timestamp(localTime(new Date(start))),
    to: timestamp(localTime(new Date(end))),
  };
}
export function defaultFilter(): ReportingFilter {
  return {
    ...presetRange("thisMonth"),
    tz: REPORT_TZ,
    basis: "cohort",
    granularity: "auto",
    compare: "none",
    compareFrom: "",
    compareTo: "",
  };
}
export function filterQuery(filter: ReportingFilter) {
  return new URLSearchParams(
    Object.entries(filter).filter(([, v]) => v !== ""),
  );
}
export function readFilter(params: URLSearchParams): ReportingFilter {
  const base = defaultFilter();
  for (const key of Object.keys(base) as (keyof ReportingFilter)[])
    if (params.has(key)) base[key] = params.get(key)!;
  return base;
}
export function validLocal(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(value)) return false;
  const parsed = new Date(timestamp(value));
  return Number.isFinite(parsed.getTime()) && localTime(parsed) === value;
}
export type SeriesRow = {
  from: string;
  endExclusive: string;
  revenue: string;
  cost: string;
  profit: string;
  completed: string;
};
export type Ranking = {
  id: string;
  name: string;
  orders: string;
  revenue: string;
  cost: string;
  profit: string;
};
export type Report = {
  from: string;
  to: string;
  endExclusive: string;
  timezone: string;
  currency: string;
  basis: string;
  resolution: string;
  generatedAt: string;
  summary: Record<string, string | null>;
  comparison: null | {
    from: string;
    to: string;
    summary: Record<string, string | null>;
    delta: Record<
      string,
      {
        current: string;
        previous: string;
        absolute: string;
        percentage: string | null;
      }
    >;
  };
  series: SeriesRow[];
  statuses: { status: string; count: string }[];
  services: Ranking[];
  customers: Ranking[];
  flows: {
    deposits: string;
    bonuses:string;
    refunds: string;
    adjustments: string;
    captured: string;
  };
  wallet: {
    current: string;
    asOfEnd: string | null;
    reconciled: boolean;
    historicalUnavailableReason: string | null;
  };
  supplier: {
    id: string;
    name: string;
    currentBalance: string | null;
    currency: string;
    checkedAt: string | null;
    historicalBalance: null;
    revenue: string;
    cost: string;
    profit: string;
  };
  reconciliation: {
    missingCloseHistory: number;
    walletReconciled: boolean;
    sourceRefundsVerified: boolean;
    operatingExpensesTracked: boolean;
    netProfit: null;
  };
  definitions: Record<string, string>;
};
export type DetailRow = {
  id: string;
  at: string;
  reference: string;
  type: string;
  status: string | null;
  service: string | null;
  serviceId: string | null;
  amount: string;
  cost: string | null;
  profit: string | null;
  customer: string;
};
export type DetailReport = {
  rows: DetailRow[];
  total: number;
  page: number;
  pageSize: number;
  from: string;
  endExclusive: string;
};
