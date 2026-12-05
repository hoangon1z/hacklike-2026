import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { api, ApiError } from "./api";
import { formatVND } from "./utils/formatVND";
import { ReportingRangePicker } from "./ReportingRangePicker";
import {
  defaultFilter,
  DetailReport,
  displayTime,
  filterQuery,
  readFilter,
  Report,
  ReportingFilter,
  SeriesRow,
} from "./reporting";
import "./business-reports.css";
const money = (value: unknown) =>
  value == null ? "N/A" : formatVND(Number(value));
const count = (value: unknown) => Number(value ?? 0).toLocaleString("vi-VN");
const statusLabels: Record<string, string> = {
  COMPLETED: "Hoàn thành",
  PARTIAL: "Chạy thiếu",
  REFUNDED: "Được hoàn",
  CANCELED: "Đã hủy",
  IN_PROGRESS: "Đang chạy",
  SUBMITTED: "Đã gửi",
  SCHEDULED: "Hẹn giờ",
  FUNDS_RESERVED: "Đã giữ tiền",
  QUEUED: "Trong hàng đợi",
  DEPOSIT: "Nạp tiền",
  DEPOSIT_BONUS:"Thưởng nạp đầu tháng",
  ORDER_CAPTURE: "Thanh toán đơn",
  REFUND: "Hoàn tiền",
  ORDER_RESERVE: "Giữ tiền",
  ORDER_RELEASE: "Giải phóng tiền giữ",
  OPENING_BALANCE: "Số dư đầu kỳ",
  ADMIN_ADJUSTMENT: "Điều chỉnh ví",
  CLOSE: "Đơn kết thúc",
  ORDER: "Đơn hàng",
};
const detailNames: Record<string, string> = {
  transactions: "Giao dịch ví",
  orders: "Đơn hàng trong báo cáo",
  revenue: "Chi tiết doanh thu",
  profit: "Chi tiết lãi gộp",
  refunds: "Giao dịch hoàn tiền",
  deposits: "Giao dịch nạp tiền",
  bonuses:"Thưởng nạp đầu tháng",
  completed: "Đơn hoàn thành",
};
function initialFilter() {
  try {
    const value = localStorage.getItem("bi-filter");
    return value ? readFilter(new URLSearchParams(value)) : defaultFilter();
  } catch {
    return defaultFilter();
  }
}
function Trend({
  series,
  onBucket,
}: {
  series: SeriesRow[];
  onBucket: (row: SeriesRow) => void;
}) {
  const [focus, setFocus] = useState<number | null>(null),
    [mode, setMode] = useState<"finance" | "cost">("finance");
  const width = Math.max(760, series.length * 18),
    height = 220,
    pad = 38;
  const values = series.flatMap((r) => [
      Number(r.revenue),
      Number(mode === "finance" ? r.profit : r.cost),
      0,
    ]),
    min = Math.min(0, ...values),
    max = Math.max(1, ...values),
    span = max - min;
  const x = (i: number) =>
      pad + ((i + 0.5) * (width - 2 * pad)) / Math.max(series.length, 1),
    y = (v: number) => height - pad - ((v - min) / span) * (height - 2 * pad);
  const line = (key: "revenue" | "profit" | "cost") =>
    series.map((r, i) => `${x(i)},${y(Number(r[key]))}`).join(" ");
  const selected = focus == null ? null : series[focus];
  return (
    <>
      <div className="bi-panel-heading">
        <div>
          <h3>Xu hướng tài chính</h3>
          <small>Chọn điểm để xem đơn và giao dịch trong đúng khoảng đó.</small>
        </div>
        <select
          aria-label="Chuỗi biểu đồ"
          value={mode}
          onChange={(e) => setMode(e.target.value as "finance" | "cost")}
        >
          <option value="finance">Doanh thu / lãi gộp</option>
          <option value="cost">Doanh thu / giá vốn</option>
        </select>
      </div>
      {!series.length ? (
        <p className="bi-empty">Không có sự kiện tài chính trong khoảng này.</p>
      ) : (
        <>
          <div className="bi-chart-scroll">
            <svg
              role="img"
              aria-label="Xu hướng doanh thu và lãi gộp; mỗi điểm có thể chọn bằng bàn phím"
              width={width}
              height={height}
              viewBox={`0 0 ${width} ${height}`}
            >
              {[0, 0.5, 1].map((t) => {
                const value = min + span * t;
                return (
                  <g key={t}>
                    <line
                      x1={pad}
                      x2={width - pad}
                      y1={y(value)}
                      y2={y(value)}
                      stroke="#e2e8f0"
                    />
                    <text x={4} y={y(value) - 5} fontSize="10" fill="#64748b">
                      {new Intl.NumberFormat("vi-VN", {
                        notation: "compact",
                      }).format(value)}
                    </text>
                  </g>
                );
              })}
              <polyline
                points={line("revenue")}
                fill="none"
                stroke="#2563eb"
                strokeWidth="2"
              />
              <polyline
                points={line(mode === "finance" ? "profit" : "cost")}
                fill="none"
                stroke="#0d9488"
                strokeWidth="2"
              />
              {series.map((row, i) => (
                <g key={row.from}>
                  <circle
                    role="button"
                    aria-label={`${displayTime(row.from)} đến trước ${displayTime(row.endExclusive)}; doanh thu ${money(row.revenue)}; lãi ${money(row.profit)}. Mở chi tiết.`}
                    tabIndex={0}
                    cx={x(i)}
                    cy={y(Number(row.revenue))}
                    r={focus === i ? 6 : 4}
                    fill="#2563eb"
                    onMouseEnter={() => setFocus(i)}
                    onFocus={() => setFocus(i)}
                    onClick={() => onBucket(row)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onBucket(row);
                      }
                    }}
                  >
                    <title>
                      {displayTime(row.from)} → trước{" "}
                      {displayTime(row.endExclusive)} | Doanh thu{" "}
                      {money(row.revenue)} | Lãi {money(row.profit)}
                    </title>
                  </circle>
                  {i % Math.max(1, Math.ceil(series.length / 8)) === 0 && (
                    <text
                      x={x(i)}
                      y={height - 7}
                      textAnchor="middle"
                      fontSize="10"
                      fill="#64748b"
                    >
                      {new Date(row.from).toLocaleString("vi-VN", {
                        timeZone: "Asia/Ho_Chi_Minh",
                        month: "2-digit",
                        day: "2-digit",
                        ...(new Date(row.endExclusive).getTime() -
                          new Date(row.from).getTime() <=
                        3600000
                          ? { hour: "2-digit", minute: "2-digit" }
                          : {}),
                      })}
                    </text>
                  )}
                </g>
              ))}
            </svg>
          </div>
          <p className="bi-chart-legend">
            <span>● Doanh thu</span>
            <span>● {mode === "finance" ? "Lãi gộp" : "Giá vốn"}</span>
          </p>
          <div className="bi-chart-tooltip" aria-live="polite">
            {selected ? (
              <>
                {displayTime(selected.from)} → trước{" "}
                {displayTime(selected.endExclusive)} · Thu{" "}
                {money(selected.revenue)} · Vốn {money(selected.cost)} · Lãi{" "}
                {money(selected.profit)}
              </>
            ) : (
              "Di chuột hoặc dùng Tab để xem chính xác từng khoảng."
            )}
          </div>
        </>
      )}
    </>
  );
}
export function AdminFinanceOverview() {
  const [params, setParams] = useSearchParams(),
    fallback = useRef(initialFilter());
  const filter = useMemo(
    () =>
      params.has("from") && params.has("to")
        ? readFilter(params)
        : fallback.current,
    [params],
  );
  const query = filterQuery(filter).toString();
  const [picker, setPicker] = useState(false),
    [report, setReport] = useState<Report | null>(null),
    [reportKey, setReportKey] = useState(""),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [revision, setRevision] = useState(0);
  const [kind, setKind] = useState(params.get("detail") ?? "transactions"),
    [page, setPage] = useState(1),
    [sort, setSort] = useState("at"),
    [direction, setDirection] = useState("desc"),
    [serviceId, setServiceId] = useState(""),
    [bucket, setBucket] = useState<SeriesRow | null>(null),
    [details, setDetails] = useState<DetailReport | null>(null),
    [detailLoading, setDetailLoading] = useState(false),
    [detailError, setDetailError] = useState(""),
    [exporting, setExporting] = useState(false),
    [exportError, setExportError] = useState(""),
    [view, setView] = useState("summary");
  const detailRef = useRef<HTMLElement>(null),
    tab = params.get("reportTab") ?? "overview";
  const apply = (next: ReportingFilter) => {
    const updated = new URLSearchParams(params);
    for (const key of Object.keys(next)) updated.delete(key);
    filterQuery(next).forEach((v, k) => updated.set(k, v));
    setParams(updated);
    fallback.current = next;
    try {
      localStorage.setItem("bi-filter", filterQuery(next).toString());
    } catch {
      /* Optional browser persistence. */
    }
    setPicker(false);
    setBucket(null);
    setPage(1);
  };
  useEffect(() => {
    if (!params.has("from") || !params.has("to")) {
      const next = new URLSearchParams(params);
      filterQuery(filter).forEach((v, k) => next.set(k, v));
      setParams(next, { replace: true });
    }
  }, [params, filter, setParams]);
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setLoading(true);
    setError("");
    setReport(null);
    api<Report>(`/admin/finance/report?${query}`, { signal: controller.signal })
      .then((value) => {
        if (active) {
          setReport(value);
          setReportKey(query);
        }
      })
      .catch((e) => {
        if (active)
          setError(
            e instanceof ApiError && e.code === "REPORT_RESOLUTION_TOO_FINE"
              ? "Độ phân giải quá nhỏ cho khoảng đã chọn. Chọn Tự động hoặc một đơn vị lớn hơn; tổng số liệu không bị cắt."
              : "Chưa tải được báo cáo. Kiểm tra khoảng thời gian và thử lại.",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [query, revision]);
  useEffect(() => {
    setBucket(null);
    setServiceId("");
    setPage(1);
  }, [query]);
  const detailParams = useMemo(() => {
    const next = new URLSearchParams(query);
    next.set("kind", kind);
    next.set("page", String(page));
    next.set("sort", sort);
    next.set("direction", direction);
    if (serviceId) next.set("serviceId", serviceId);
    if (bucket) {
      next.set("from", bucket.from.replace(".000Z", "Z"));
      next.set(
        "to",
        new Date(new Date(bucket.endExclusive).getTime() - 1000)
          .toISOString()
          .replace(".000Z", "Z"),
      );
    }
    return next.toString();
  }, [query, kind, page, sort, direction, serviceId, bucket]);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setDetailLoading(true);
    setDetails(null);
    setDetailError("");
    api<DetailReport>(`/admin/finance/details?${detailParams}`, {
      signal: controller.signal,
    })
      .then((value) => {
        if (active) setDetails(value);
      })
      .catch(() => {
        if (active)
          setDetailError("Không tải được chi tiết. Vui lòng thử lại.");
      })
      .finally(() => {
        if (active) setDetailLoading(false);
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [detailParams, revision]);
  const current = reportKey === query ? report : null;
  const drill = (
    nextKind: string,
    nextBucket: SeriesRow | null = null,
    nextService = "",
  ) => {
    setKind(nextKind);
    setPage(1);
    setBucket(nextBucket);
    setServiceId(nextService);
    const next = new URLSearchParams(params);
    next.set("detail", nextKind);
    next.set("reportTab", "details");
    setParams(next, { replace: true });
    setTimeout(
      () =>
        detailRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        }),
      50,
    );
  };
  const changeTab = (nextTab: string) => {
    const next = new URLSearchParams(params);
    next.set("reportTab", nextTab);
    setParams(next, { replace: true });
  };
  const exportReport = async (format: string) => {
    setExporting(true);
    setExportError("");
    const q = new URLSearchParams(view === "details" ? detailParams : query);
    q.delete("page");
    q.set("format", format);
    q.set("view", view);
    try {
      const response = await fetch(`/api/admin/finance/export?${q}`, {
        credentials: "include",
      });
      if (!response.ok) throw new Error();
      const blob = await response.blob();
      if (!blob.size) throw new Error();
      const href = URL.createObjectURL(blob),
        link = document.createElement("a");
      link.href = href;
      link.download = `bao-cao-${view}.${format}`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(href), 1000);
    } catch {
      setExportError(
        "Xuất báo cáo chưa hoàn tất. Vui lòng thử lại; nếu dữ liệu lớn, chia khoảng thời gian để xuất.",
      );
    } finally {
      setExporting(false);
    }
  };
  const metrics = current
    ? [
        ["Doanh thu thuần", current.summary.revenue, "revenue", "revenue"],
        ["Lãi gộp ước tính", current.summary.profit, "profit", "profit"],
        [
          "Biên lãi gộp",
          current.summary.margin == null
            ? "N/A"
            : `${Number(current.summary.margin).toLocaleString("vi-VN")}%`,
          "profit",
          "",
        ],
        ["Đơn hoàn thành", current.summary.completed, "completed", "completed"],
        [
          "Giá trị đơn kết thúc TB",
          current.summary.averageOrderValue,
          "revenue",
          "",
        ],
        ["Tiền hoàn trong kỳ", current.flows.refunds, "refunds", ""],
      ]
    : [];
  return (
    <section
      className="admin-finance-overview bi-dashboard"
      aria-label="Báo cáo kinh doanh"
      aria-busy={loading}
    >
      <div className="bi-title-row">
        <div>
          <h2>Doanh thu & lãi gộp</h2>
          <p>Phân tích tài chính · VND · Asia/Ho_Chi_Minh (UTC+07:00)</p>
        </div>
        <button
          className="secondary"
          onClick={() => setRevision((v) => v + 1)}
          disabled={loading}
        >
          Cập nhật
        </button>
      </div>
      <div className="bi-toolbar">
        <button
          className="bi-range-trigger"
          onClick={() => setPicker(true)}
          aria-haspopup="dialog"
        >
          <small>Khoảng báo cáo · đến hết giây cuối</small>
          <strong>
            {displayTime(filter.from)} → {displayTime(filter.to)}
          </strong>
          <span>Chọn ngày, giờ, phút, giây ▾</span>
        </button>
        <label>
          Cơ sở báo cáo
          <select
            value={filter.basis}
            onChange={(e) => apply({ ...filter, basis: e.target.value })}
          >
            <option value="cohort">Theo ngày tạo đơn (báo cáo cũ)</option>
            <option value="events">Theo sự kiện kết thúc / hoàn</option>
          </select>
        </label>
        <label>
          Độ phân giải
          <select
            value={filter.granularity}
            onChange={(e) => apply({ ...filter, granularity: e.target.value })}
          >
            {[
              ["auto", "Tự động"],
              ["minute", "Phút"],
              ["hour", "Giờ"],
              ["day", "Ngày"],
              ["week", "Tuần"],
              ["month", "Tháng"],
              ["quarter", "Quý"],
              ["year", "Năm"],
            ].map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </label>
        <button className="secondary" onClick={() => setPicker(true)}>
          {filter.compare === "none" ? "＋ So sánh kỳ" : "Chỉnh kỳ so sánh"}
        </button>
      </div>
      {picker && (
        <ReportingRangePicker
          filter={filter}
          onApply={apply}
          onClose={() => setPicker(false)}
        />
      )}
      <nav className="bi-tabs" aria-label="Mục báo cáo">
        {[
          ["overview", "Tổng quan"],
          ["services", "Site mẹ & dịch vụ"],
          ["customers", "Khách hàng"],
          ["details", "Chi tiết giao dịch"],
          ["reconciliation", "Đối soát"],
        ].map(([v, l]) => (
          <button
            key={v}
            aria-current={tab === v ? "page" : undefined}
            onClick={() => changeTab(v)}
          >
            {l}
          </button>
        ))}
      </nav>
      {loading && (
        <div
          className="bi-skeletons"
          role="status"
          aria-label="Đang tải báo cáo"
        >
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} />
          ))}
          <span>Đang tổng hợp dữ liệu…</span>
        </div>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {current && (
        <>
          <p className="bi-scope">
            {current.basis === "events"
              ? "Theo thời điểm kết thúc lần đầu và ngày hoàn tiền; gồm cả đơn được tạo trước kỳ."
              : "Theo ngày tạo đơn; trạng thái và khoản hoàn là dữ liệu hiện tại, không phải ảnh chụp lịch sử."}{" "}
            {current.basis === "events" &&
              current.reconciliation.missingCloseHistory > 0 &&
              `${count(current.reconciliation.missingCloseHistory)} đơn cũ thiếu lịch sử kết thúc, không được tự gán vào kỳ.`}
          </p>
          {filter.compare !== "none" && !current.comparison && (
            <p className="bi-comparison-scope">
              So sánh: N/A — kỳ đối chiếu nằm ngoài lịch được hỗ trợ.
            </p>
          )}
          {current.comparison && (
            <p className="bi-comparison-scope">
              So sánh với {displayTime(current.comparison.from)} →{" "}
              {displayTime(current.comparison.to)} · Dịch tháng/năm chặn ở ngày
              cuối tháng đích. Chênh lệch số đơn:{" "}
              {count(current.comparison.delta.orders.absolute)} (
              {count(current.summary.orders)} so với{" "}
              {count(current.comparison.summary.orders)}).
            </p>
          )}
          {tab === "overview" && (
            <>
              <div className="bi-kpis">
                {metrics.map(([label, value, detail, deltaKey], i) => {
                  const delta = deltaKey
                    ? current.comparison?.delta[deltaKey as string]
                    : null;
                  return (
                    <button
                      className="bi-kpi"
                      key={String(label)}
                      onClick={() => drill(String(detail))}
                    >
                      <small>{label}</small>
                      <strong>
                        {i === 2
                          ? value
                          : i === 3
                            ? count(value)
                            : money(value)}
                      </strong>
                      {delta ? (
                        <span
                          className={
                            Number(delta.absolute) < 0
                              ? "bi-negative"
                              : "bi-positive"
                          }
                        >
                          {Number(delta.absolute) > 0 ? "+" : ""}
                          {i === 3
                            ? count(delta.absolute)
                            : money(delta.absolute)}{" "}
                          ·{" "}
                          {delta.percentage == null
                            ? "N/A"
                            : `${delta.percentage}%`}
                          <small>
                            Kỳ trước:{" "}
                            {i === 3
                              ? count(delta.previous)
                              : money(delta.previous)}
                          </small>
                        </span>
                      ) : (
                        <span>Xem chi tiết →</span>
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="bi-grid">
                <section className="bi-panel bi-span-8">
                  <Trend
                    series={current.series}
                    onBucket={(row) => drill("revenue", row)}
                  />
                  <small>
                    Độ phân giải: {current.resolution} · Chỉ các khoảng có sự
                    kiện; khoảng không hiển thị có giá trị 0. Tổng tiền được
                    cộng chính xác ở máy chủ.
                  </small>
                </section>
                <section className="bi-panel bi-span-4">
                  <h3>Trạng thái đơn</h3>
                  {current.statuses.length ? (
                    current.statuses.map((row) => (
                      <button
                        className="bi-status-row"
                        key={row.status}
                        onClick={() => drill("orders")}
                      >
                        <span>{statusLabels[row.status] ?? row.status}</span>
                        <strong>{count(row.count)}</strong>
                      </button>
                    ))
                  ) : (
                    <p className="bi-empty">Không có đơn trong kỳ.</p>
                  )}
                  <p>
                    Hoàn thành:{" "}
                    {Number(current.summary.orders) > 0
                      ? `${((Number(current.summary.completed) / Number(current.summary.orders)) * 100).toFixed(1)}%`
                      : "N/A"}
                  </p>
                </section>
                <section className="bi-panel bi-span-6">
                  <h3>Doanh thu / giá vốn</h3>
                  {[
                    ["Doanh thu", current.summary.revenue, "revenue"],
                    ["Giá vốn chốt", current.summary.cost, "profit"],
                    ["Lãi gộp ước tính", current.summary.profit, "profit"],
                  ].map(([label, value, detail]) => (
                    <button
                      className="bi-money-row"
                      key={String(label)}
                      onClick={() => drill(String(detail))}
                    >
                      <span>{label}</span>
                      <strong>{money(value)}</strong>
                    </button>
                  ))}
                  <small>
                    Giá vốn chưa trừ hoàn từ site mẹ. Chưa có dữ liệu chi phí
                    vận hành để tính lãi ròng.
                  </small>
                </section>
                <section className="bi-panel bi-span-6">
                  <h3>Dòng tiền trong khoảng đã chọn</h3>
                  {[
                    ["Khách nạp ví", current.flows.deposits, "deposits"],
                      ["Thưởng nạp đầu tháng",current.flows.bonuses,"bonuses"],
                    [
                      "Trừ ví thanh toán đơn",
                      current.flows.captured,
                      "transactions",
                    ],
                    ["Hoàn vào ví khách", current.flows.refunds, "refunds"],
                  ].map(([label, value, detail]) => (
                    <button
                      className="bi-money-row"
                      key={label}
                      onClick={() => drill(detail)}
                    >
                      <span>{label}</span>
                      <strong>{money(value)}</strong>
                    </button>
                  ))}
                  <small>Nạp ví là dòng tiền, không phải doanh thu.</small>
                </section>
              </div>
            </>
          )}
          {(tab === "services" || tab === "overview") && (
            <section className="bi-panel">
              <h3>Nhà cung cấp chính</h3>
              <button className="bi-supplier" onClick={() => drill("profit")}>
                <b>{current.supplier.name}</b>
                <span>Thu: {money(current.supplier.revenue)}</span>
                <span>Vốn: {money(current.supplier.cost)}</span>
                <span>Lãi ước tính: {money(current.supplier.profit)}</span>
              </button>
              <p>
                Số dư site mẹ hiện tại:{" "}
                <b>
                  {current.supplier.currentBalance == null
                    ? "N/A"
                    : `${Number(current.supplier.currentBalance).toLocaleString("vi-VN", { maximumFractionDigits: 6 })} ${current.supplier.currency}`}
                </b>{" "}
                · Kiểm tra:{" "}
                {current.supplier.checkedAt
                  ? displayTime(current.supplier.checkedAt)
                  : "Chưa có dữ liệu"}
                . Chưa có lịch sử để xác định số dư cuối kỳ.
              </p>
              {tab === "services" && (
                <>
                  <h3>Hiệu quả từng dịch vụ</h3>
                  <div className="bi-table-scroll">
                    <table>
                      <thead>
                        <tr>
                          <th>Dịch vụ</th>
                          <th>Đơn</th>
                          <th>Doanh thu</th>
                          <th>Giá vốn</th>
                          <th>Lãi gộp</th>
                        </tr>
                      </thead>
                      <tbody>
                        {current.services.map((row) => (
                          <tr key={row.id}>
                            <td>
                              <button
                                className="bi-text-button"
                                onClick={() => drill("profit", null, row.id)}
                              >
                                {row.name}
                              </button>
                            </td>
                            <td>{count(row.orders)}</td>
                            <td>{money(row.revenue)}</td>
                            <td>{money(row.cost)}</td>
                            <td>{money(row.profit)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {!current.services.length && (
                      <p className="bi-empty">Chưa có đơn dịch vụ trong kỳ.</p>
                    )}
                  </div>
                </>
              )}
            </section>
          )}
          {tab === "customers" && (
            <section className="bi-panel">
              <h3>20 khách hàng có doanh thu cao nhất trong kỳ</h3>
              <div className="bi-table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Khách hàng</th>
                      <th>Đơn</th>
                      <th>Doanh thu</th>
                      <th>Lãi gộp ước tính</th>
                    </tr>
                  </thead>
                  <tbody>
                    {current.customers.map((row) => (
                      <tr key={row.id}>
                        <td>{row.name}</td>
                        <td>{count(row.orders)}</td>
                        <td>{money(row.revenue)}</td>
                        <td>{money(row.profit)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!current.customers.length && (
                  <p className="bi-empty">Chưa có khách hàng trong kỳ.</p>
                )}
              </div>
            </section>
          )}
          {(tab === "reconciliation" || tab === "overview") && (
            <section className="bi-panel">
              <h3>Ví khách hàng & đối soát</h3>
              <div className="bi-reconciliation">
                <div>
                  <small>Nghĩa vụ ví khách tại cuối kỳ</small>
                  <strong>{money(current.wallet.asOfEnd)}</strong>
                  <span>
                    {current.wallet.historicalUnavailableReason ??
                      "Sổ của từng ví khớp số dư hiện tại."}
                  </span>
                </div>
                <div>
                  <small>Số dư ví hiện tại (mọi khách hàng)</small>
                  <strong>{money(current.wallet.current)}</strong>
                  <span>
                    Đây là ảnh chụp hiện tại, không phải doanh thu hay số dư
                    cuối kỳ.
                  </span>
                </div>
                <div>
                  <small>Đơn kết thúc thiếu lịch sử thời điểm</small>
                  <strong>
                    {count(current.reconciliation.missingCloseHistory)}
                  </strong>
                  <span>
                    Chế độ sự kiện không tự suy đoán thời điểm cho các đơn này.
                  </span>
                </div>
              </div>
              {tab === "reconciliation" && (
                <>
                  <p className="finance-warning">
                    {count(current.summary.missingCapture)} đơn hoàn thành thiếu
                    bút toán thu; {count(current.summary.negativeEstimate)} đơn
                    lãi ước tính âm; {count(current.summary.sourceRefundReview)}{" "}
                    đơn chạy thiếu/hoàn cần đối soát giá vốn. Chưa đối soát tiền
                    site mẹ trừ/hoàn từng đơn. Chưa có sổ chi phí vận hành, vốn
                    nạp site mẹ và lịch sử số dư site mẹ. Lãi ròng: N/A.
                  </p>
                  <dl>
                    {Object.entries(current.definitions).map(([key, value]) => (
                      <div key={key}>
                        <dt>
                          {
                            (
                              {
                                revenue: "Doanh thu",
                                cost: "Giá vốn",
                                wallet: "Ví lịch sử",
                                comparison: "So sánh",
                                supplier: "Nhà cung cấp",
                              } as Record<string, string>
                            )[key]
                          }
                        </dt>
                        <dd>{value}</dd>
                      </div>
                    ))}
                  </dl>
                </>
              )}
            </section>
          )}
        </>
      )}
      {(tab === "details" || tab === "overview") && (
        <section
          className="bi-panel bi-detail-panel"
          ref={detailRef}
          aria-busy={detailLoading}
        >
          <div className="bi-panel-heading">
            <h3>{detailNames[kind] ?? "Chi tiết"}</h3>
            <select
              aria-label="Loại chi tiết"
              value={kind}
              onChange={(e) => {
                setKind(e.target.value);
                setPage(1);
              }}
            >
              {Object.entries(detailNames).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
            <select
              aria-label="Sắp xếp chi tiết"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                setPage(1);
              }}
            >
              <option value="at">Theo thời gian</option>
              <option value="amount">Theo số tiền</option>
            </select>
            <button
              className="secondary"
              onClick={() => {
                setDirection(direction === "desc" ? "asc" : "desc");
                setPage(1);
              }}
            >
              {direction === "desc" ? "Giảm dần ↓" : "Tăng dần ↑"}
            </button>
          </div>
          {(bucket || serviceId) && (
            <p className="bi-detail-filter">
              {bucket &&
                `${displayTime(bucket.from)} → trước ${displayTime(bucket.endExclusive)}`}{" "}
              {serviceId &&
                `Dịch vụ: ${current?.services.find((s) => s.id === serviceId)?.name ?? serviceId}`}{" "}
              <button
                className="bi-text-button"
                onClick={() => {
                  setBucket(null);
                  setServiceId("");
                  setPage(1);
                }}
              >
                Bỏ lọc chi tiết
              </button>
            </p>
          )}
          {detailLoading ? (
            <p role="status">Đang tải chi tiết…</p>
          ) : detailError ? (
            <p className="form-error" role="alert">
              {detailError}
            </p>
          ) : (
            details && (
              <>
                <div className="bi-table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Thời gian (UTC+07)</th>
                        <th>Mã tham chiếu</th>
                        <th>Loại / trạng thái</th>
                        <th>Khách hàng / dịch vụ</th>
                        <th>Số tiền</th>
                        <th>Giá vốn</th>
                        <th>Lãi ước tính</th>
                      </tr>
                    </thead>
                    <tbody>
                      {details.rows.map((row) => (
                        <tr key={row.id}>
                          <td>{displayTime(row.at)}</td>
                          <td>{row.reference}</td>
                          <td>
                            {statusLabels[row.type] ?? row.type}
                            <small>
                              {row.status &&
                                (statusLabels[row.status] ?? row.status)}
                            </small>
                          </td>
                          <td>
                            {row.customer}
                            <small>{row.service}</small>
                          </td>
                          <td>{money(row.amount)}</td>
                          <td>{money(row.cost)}</td>
                          <td>{money(row.profit)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {!details.rows.length && (
                    <p className="bi-empty">
                      Không có bản ghi trong khoảng thời gian và bộ lọc này.
                    </p>
                  )}
                </div>
                <div className="bi-pagination">
                  <span>
                    {count(details.total)} bản ghi · Trang {details.page}/
                    {Math.max(1, Math.ceil(details.total / details.pageSize))}
                  </span>
                  <button
                    className="secondary"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    Trước
                  </button>
                  <button
                    className="secondary"
                    disabled={page * details.pageSize >= details.total}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Sau
                  </button>
                </div>
              </>
            )
          )}
        </section>
      )}
      <div className="bi-export">
        <label>
          Nội dung xuất
          <select value={view} onChange={(e) => setView(e.target.value)}>
            <option value="summary">Tổng quan đang lọc</option>
            <option value="details">Toàn bộ chi tiết đang lọc</option>
            <option value="services">Hiệu quả dịch vụ</option>
            <option value="supplier">Nhà cung cấp chính</option>
            <option value="reconciliation">Đối soát tài chính</option>
          </select>
        </label>
        <button
          className="secondary"
          disabled={exporting || loading || !!error}
          onClick={() => void exportReport("csv")}
        >
          {exporting ? "Đang xuất…" : "Xuất CSV"}
        </button>
        <button
          className="secondary"
          disabled={exporting || loading || !!error}
          onClick={() => void exportReport("xlsx")}
        >
          Xuất Excel
        </button>
        <button
          className="secondary"
          disabled={!current}
          onClick={() => window.print()}
        >
          In trang đang xem / PDF
        </button>
      </div>
      {exportError && (
        <p className="form-error" role="alert">
          {exportError}
        </p>
      )}
      <p className="bi-report-footer">
        {current
          ? `Tạo lúc ${displayTime(current.generatedAt)} · ${current.currency} · ${current.timezone}`
          : ""}{" "}
        · Xuất chi tiết gồm toàn bộ bản ghi khớp bộ lọc, không chỉ trang đang
        xem.
      </p>
    </section>
  );
}
