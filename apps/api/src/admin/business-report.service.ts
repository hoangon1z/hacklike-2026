import { BadRequestException, Injectable } from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import {
  chartResolution,
  comparisonRange,
  REPORT_TZ,
  ReportingRange,
  resolveReportRange,
} from "./reporting-range";

export type ReportOptions = {
  from?: string;
  to?: string;
  period?: string;
  tz?: string;
  basis?: string;
  granularity?: string;
  compare?: string;
  compareFrom?: string;
  compareTo?: string;
  kind?: string;
  serviceId?: string;
  page?: number;
  sort?: string;
  direction?: string;
};
type Row = Record<string, unknown>;
// Prisma raw Date parameters are timestamptz; columns are UTC timestamp(3).
// Send an explicit UTC timestamp literal to avoid the connection timezone shifting comparisons.
const utc = (date: Date) => Prisma.sql`${date.toISOString()}::timestamp`;
const closed = Prisma.sql`('COMPLETED','PARTIAL','REFUNDED')`;
const numeric = (value: unknown) => (value == null ? "0" : String(value));
const jsonRow = (row: Row) =>
  Object.fromEntries(
    Object.entries(row).map(([k, v]) => [
      k,
      v instanceof Date
        ? v.toISOString()
        : v instanceof Prisma.Decimal || typeof v === "bigint"
          ? String(v)
          : v,
    ]),
  );

@Injectable()
export class BusinessReportService {
  constructor(private readonly db: PrismaService) {}
  private range(options: ReportOptions) {
    return resolveReportRange(options);
  }
  // Both cohort and event reports expose one row per financial event/cohort order.
  // Never infer completion timestamps from Order.updatedAt.
  private ledger(range: ReportingRange, options: ReportOptions): Prisma.Sql {
    const { start, endExclusive: end } = range;
    const service = options.serviceId
      ? Prisma.sql`AND o."serviceId"=${options.serviceId}`
      : Prisma.empty;
    if ((options.basis ?? "cohort") === "cohort")
      return Prisma.sql`
      WITH ledger AS (
        SELECT o.id AS "orderId",o."publicId",o."userId",o."serviceId",o.status::text AS status,o."createdAt" AS at,
          CASE WHEN o.status IN ${closed} THEN COALESCE(w.captured,0)-COALESCE(w.refunded,0) ELSE 0 END AS revenue,
          CASE WHEN o.status IN ${closed} AND o."providerOrderId" IS NOT NULL THEN o."costAmount" ELSE 0 END AS cost,
          CASE WHEN o.status='COMPLETED' THEN 1 ELSE 0 END AS completed,
          CASE WHEN o.status IN ${closed} THEN 1 ELSE 0 END AS "closedOrders",
          COALESCE(w.captured,0) AS captured,COALESCE(w.refunded,0) AS refunded,'ORDER'::text AS kind
        FROM "Order" o LEFT JOIN LATERAL (
          SELECT -COALESCE(SUM(amount) FILTER(WHERE type='ORDER_CAPTURE'),0) AS captured,
            COALESCE(SUM(amount) FILTER(WHERE type='REFUND'),0) AS refunded
          FROM "WalletTransaction" WHERE "referenceType"='ORDER' AND "referenceId"=o.id
        ) w ON true WHERE o."createdAt">=${utc(start)} AND o."createdAt"<${utc(end)} ${service}
      )`;
    if (options.basis !== "events")
      throw new BadRequestException("Cơ sở báo cáo không hợp lệ.");
    return Prisma.sql`
      WITH first_close AS (
        SELECT DISTINCT ON(h."orderId") h."orderId",h."createdAt" AS at,h."toStatus"::text AS status
        FROM "OrderStatusHistory" h WHERE h."toStatus" IN ${closed} AND h."createdAt"<${utc(end)}
        ORDER BY h."orderId",h."createdAt",h.id
      ), ledger AS (
        SELECT o.id AS "orderId",o."publicId",o."userId",o."serviceId",c.status,c.at,
          COALESCE(w.captured,0)-COALESCE(w.refunded,0) AS revenue,
          CASE WHEN o."providerOrderId" IS NOT NULL THEN o."costAmount" ELSE 0 END AS cost,
          CASE WHEN c.status='COMPLETED' THEN 1 ELSE 0 END AS completed,1 AS "closedOrders",
          COALESCE(w.captured,0) AS captured,COALESCE(w.refunded,0) AS refunded,'CLOSE'::text AS kind
        FROM first_close c JOIN "Order" o ON o.id=c."orderId"
        LEFT JOIN LATERAL (
          SELECT -COALESCE(SUM(amount) FILTER(WHERE type='ORDER_CAPTURE'),0) AS captured,
            COALESCE(SUM(amount) FILTER(WHERE type='REFUND' AND "createdAt"<c.at),0) AS refunded
          FROM "WalletTransaction" WHERE "referenceType"='ORDER' AND "referenceId"=o.id AND "createdAt"<=c.at
        ) w ON true WHERE c.at>=${utc(start)} AND c.at<${utc(end)} ${service}
        UNION ALL
        SELECT o.id,o."publicId",o."userId",o."serviceId",c.status,w."createdAt",-w.amount,0,0,0,0,w.amount,'REFUND'
        FROM "WalletTransaction" w JOIN first_close c ON c."orderId"=w."referenceId" JOIN "Order" o ON o.id=c."orderId"
        WHERE w."referenceType"='ORDER' AND w.type='REFUND' AND w."createdAt">=c.at
          AND w."createdAt">=${utc(start)} AND w."createdAt"<${utc(end)} ${service}
      )`;
  }
  private async summary(
    tx: Prisma.TransactionClient,
    range: ReportingRange,
    options: ReportOptions,
  ) {
    const [row] = await tx.$queryRaw<
      Row[]
    >(Prisma.sql`${this.ledger(range, options)}
      SELECT COALESCE(SUM(revenue),0) AS revenue,COALESCE(SUM(cost),0) AS cost,
        COALESCE(SUM(revenue-cost),0) AS profit,COALESCE(SUM(completed),0) AS completed,
        COALESCE(SUM("closedOrders"),0) AS "closedOrders",COUNT(DISTINCT "orderId") AS orders,
        CASE WHEN SUM(revenue)<>0 THEN ROUND(SUM(revenue-cost)/SUM(revenue)*100,4) END AS margin,
        CASE WHEN SUM("closedOrders")>0 THEN ROUND(SUM(revenue)/SUM("closedOrders"),2) END AS "averageOrderValue",
        COALESCE(SUM(captured),0) AS captured,COALESCE(SUM(refunded),0) AS refunded,
        COUNT(*) FILTER(WHERE completed>0 AND captured=0) AS "missingCapture",
        COUNT(*) FILTER(WHERE "closedOrders">0 AND revenue<cost) AS "negativeEstimate",
        COUNT(*) FILTER(WHERE "closedOrders">0 AND status IN ('PARTIAL','REFUNDED') AND cost>0) AS "sourceRefundReview" FROM ledger`);
    return jsonRow(row);
  }
  async overview(options: ReportOptions) {
    const range = this.range(options),
      resolution = chartResolution(range, options.granularity),
      compare = comparisonRange(
        range,
        options.compare ?? "none",
        options.compareFrom,
        options.compareTo,
      );
    const { start, endExclusive: end } = range;
    return this.db.$transaction(
      async (tx) => {
        const current = await this.summary(tx, range, options),
          previous = compare ? await this.summary(tx, compare, options) : null;
        const [
          series,
          statuses,
          services,
          flows,
          wallets,
          provider,
          coverage,
          customers,
        ] = await Promise.all([
          tx.$queryRaw<
            Row[]
          >(Prisma.sql`${this.ledger(range, options)}, buckets AS (
          SELECT date_trunc(${resolution},at + interval '7 hours') - interval '7 hours' AS bucket,
            SUM(revenue) AS revenue,SUM(cost) AS cost,SUM(revenue-cost) AS profit,SUM(completed) AS completed
          FROM ledger GROUP BY bucket
        ) SELECT GREATEST(bucket,${utc(start)}::timestamp) AS "from",LEAST(bucket + ('1 ' || ${resolution})::interval,${utc(end)}::timestamp) AS "endExclusive",
          revenue,cost,profit,completed FROM buckets ORDER BY bucket`),
          tx.$queryRaw<Row[]>(
            Prisma.sql`${this.ledger(range, options)} SELECT status,COUNT(DISTINCT "orderId") AS count FROM ledger GROUP BY status ORDER BY count DESC`,
          ),
          tx.$queryRaw<
            Row[]
          >(Prisma.sql`${this.ledger(range, options)} SELECT s.id,s."displayName" AS name,COUNT(DISTINCT l."orderId") AS orders,
          SUM(l.revenue) AS revenue,SUM(l.cost) AS cost,SUM(l.revenue-l.cost) AS profit FROM ledger l JOIN "Service" s ON s.id=l."serviceId"
          GROUP BY s.id,s."displayName" ORDER BY profit DESC,s.id`),
          tx.$queryRaw<
            Row[]
          >(Prisma.sql`SELECT type::text AS type,COALESCE(SUM(amount),0) AS amount,COUNT(*) AS count FROM "WalletTransaction"
          WHERE "createdAt">=${utc(start)} AND "createdAt"<${utc(end)} GROUP BY type`),
          tx.$queryRaw<Row[]>(Prisma.sql`WITH totals AS (
            SELECT "walletId",SUM(amount) AS balance,
              COALESCE(SUM(amount) FILTER(WHERE "createdAt"<${utc(end)}),0) AS historical
            FROM "WalletTransaction" WHERE type NOT IN ('ORDER_RESERVE','ORDER_RELEASE') GROUP BY "walletId"
          ) SELECT COALESCE(SUM(v.balance),0) AS current,COALESCE(SUM(t.balance),0) AS "ledgerCurrent",
            COALESCE(SUM(t.historical),0) AS historical,
            COUNT(*) FILTER(WHERE v.balance<>COALESCE(t.balance,0)) AS mismatches,
            (SELECT COUNT(*) FROM "LegacyUserImport" WHERE "importedAt">=${utc(end)} AND "legacyCreatedAt"<${utc(end)}) AS "legacyCoverageGaps"
          FROM "Wallet" v LEFT JOIN totals t ON t."walletId"=v.id`),
          tx.providerState.findUnique({
            where: { id: "primary" },
            select: {
              balance: true,
              currency: true,
              lastCheckedAt: true,
              status: true,
            },
          }),
          tx.$queryRaw<
            Row[]
          >(Prisma.sql`SELECT COUNT(*) AS count FROM "Order" o WHERE o.status IN ${closed}
          AND o."createdAt"<${utc(end)} AND NOT EXISTS(SELECT 1 FROM "OrderStatusHistory" h WHERE h."orderId"=o.id AND h."toStatus" IN ${closed})`),
          tx.$queryRaw<
            Row[]
          >(Prisma.sql`${this.ledger(range, options)} SELECT u.id,u."displayName" AS name,COUNT(DISTINCT l."orderId") AS orders,
          SUM(l.revenue) AS revenue,SUM(l.revenue-l.cost) AS profit FROM ledger l JOIN "User" u ON u.id=l."userId"
          GROUP BY u.id,u."displayName" ORDER BY revenue DESC,u.id LIMIT 20`),
        ]);
        const delta: Record<string, unknown> = {};
        if (previous)
          for (const key of ["revenue", "profit", "orders", "completed"]) {
            const value = new Prisma.Decimal(numeric(current[key])),
              baseline = new Prisma.Decimal(numeric(previous[key])),
              difference = value.sub(baseline);
            delta[key] = {
              current: value.toFixed(2),
              previous: baseline.toFixed(2),
              absolute: difference.toFixed(2),
              percentage: baseline.isZero()
                ? null
                : difference.div(baseline.abs()).mul(100).toFixed(2),
            };
          }
        const wallet = wallets[0],
          reconciled = Number(wallet.mismatches) === 0;
        const movement = (type: string) =>
          numeric(flows.find((r) => r.type === type)?.amount);
        return {
          from: start.toISOString(),
          to: new Date(end.getTime() - 1000).toISOString(),
          endExclusive: end.toISOString(),
          timezone: REPORT_TZ,
          currency: "VND",
          basis: options.basis ?? "cohort",
          resolution,
          generatedAt: new Date().toISOString(),
          summary: current,
          comparison: previous
            ? {
                from: compare!.start.toISOString(),
                to: new Date(
                  compare!.endExclusive.getTime() - 1000,
                ).toISOString(),
                summary: previous,
                delta,
              }
            : null,
          series: series.map(jsonRow),
          statuses: statuses.map(jsonRow),
          services: services.map(jsonRow),
          customers: customers.map(jsonRow),
          flows: {
            deposits: movement("DEPOSIT"),
            bonuses:movement("DEPOSIT_BONUS"),
            refunds: movement("REFUND"),
            adjustments: movement("ADMIN_ADJUSTMENT"),
            captured: new Prisma.Decimal(movement("ORDER_CAPTURE"))
              .negated()
              .toFixed(2),
          },
          wallet: {
            current: numeric(wallet.current),
            asOfEnd:
              reconciled && Number(wallet.legacyCoverageGaps) === 0
                ? numeric(wallet.historical)
                : null,
            reconciled,
            historicalUnavailableReason: !reconciled
              ? "Sổ của từng ví chưa khớp số dư hiện tại."
              : Number(wallet.legacyCoverageGaps) > 0
                ? "Chưa có lịch sử biến động ví trước thời điểm nhập số dư từ hệ thống cũ."
                : null,
          },
          supplier: {
            id: "primary",
            name: "Site mẹ (nhà cung cấp chính)",
            currentBalance: provider ? String(provider.balance) : null,
            currency: provider?.currency ?? "VND",
            checkedAt: provider?.lastCheckedAt ?? null,
            historicalBalance: null,
            status: provider?.status ?? "UNKNOWN",
            revenue: current.revenue,
            cost: current.cost,
            profit: current.profit,
          },
          reconciliation: {
            missingCloseHistory: Number(coverage[0].count),
            walletReconciled: reconciled,
            sourceRefundsVerified: false,
            operatingExpensesTracked: false,
            netProfit: null,
          },
          definitions: {
            revenue:
              options.basis === "events"
                ? "Thu ví ghi nhận khi đơn kết thúc lần đầu, trừ hoàn trước thời điểm đó; hoàn sau đó ghi âm tại ngày hoàn."
                : "Thu ví trừ toàn bộ hoàn tiền của đơn tạo trong kỳ, theo trạng thái hiện tại.",
            cost: "Giá vốn chốt của đơn kết thúc có mã site mẹ; chưa đối soát hoàn vốn.",
            wallet:
              "Tổng bút toán làm thay đổi số dư trước cuối kỳ; chỉ hiển thị khi sổ của từng ví khớp số dư hiện tại.",
            comparison:
              "Dịch tháng/năm: chặn ngày ở ngày cuối tháng đích; dịch hai mốc kết thúc bao gồm giây cuối.",
            supplier:
              "Hệ thống có một kết nối site mẹ. providerName là tên dịch vụ, không phải nhà cung cấp.",
          },
        };
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
        timeout: 60000,
      },
    );
  }
  async details(options: ReportOptions) {
    const range = this.range(options),
      page = options.page ?? 1,
      limit = 50;
    if (!Number.isInteger(page) || page < 1 || page > 1000000)
      throw new BadRequestException("Trang không hợp lệ.");
    const kinds = [
      "orders",
      "revenue",
      "profit",
      "refunds",
      "deposits",
      "bonuses",
      "transactions",
      "completed",
    ];
    const kind = options.kind ?? "transactions";
    if (!kinds.includes(kind))
      throw new BadRequestException("Loại chi tiết không hợp lệ.");
    return this.db.$transaction(
      async (tx) => {
        const query = this.detailQuery(range, options, kind);
        const sort =
          options.sort === "amount" ? Prisma.sql`amount` : Prisma.sql`at`;
        const direction =
          options.direction === "asc" ? Prisma.sql`ASC` : Prisma.sql`DESC`;
        const [rows, [count]] = await Promise.all([
          tx.$queryRaw<Row[]>(
            Prisma.sql`${query} SELECT * FROM details ORDER BY ${sort} ${direction},id ${direction} LIMIT ${limit} OFFSET ${(page - 1) * limit}`,
          ),
          tx.$queryRaw<Row[]>(
            Prisma.sql`${query} SELECT COUNT(*) AS total FROM details`,
          ),
        ]);
        return {
          rows: rows.map(jsonRow),
          total: Number(count.total),
          page,
          pageSize: limit,
          from: range.start.toISOString(),
          endExclusive: range.endExclusive.toISOString(),
        };
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
        timeout: 60000,
      },
    );
  }
  private detailQuery(
    range: ReportingRange,
    options: ReportOptions,
    kind: string,
  ) {
    if (["orders", "revenue", "profit", "completed"].includes(kind))
      return Prisma.sql`${this.ledger(range, options)}, details AS (
      SELECT l."orderId" || ':' || l.kind || ':' || l.at::text AS id,l.at,l."publicId" AS reference,l.kind AS type,l.status,
        s."displayName" AS service,l."serviceId",l.revenue AS amount,l.cost,l.revenue-l.cost AS profit,u."displayName" AS customer
      FROM ledger l JOIN "Service" s ON s.id=l."serviceId" JOIN "User" u ON u.id=l."userId"
      ${kind === "completed" ? Prisma.sql`WHERE l.completed>0` : kind === "revenue" || kind === "profit" ? Prisma.sql`WHERE l."closedOrders">0 OR l.kind='REFUND'` : Prisma.empty}
    )`;
    const type =
      kind === "bonuses" ? Prisma.sql`AND w.type='DEPOSIT_BONUS'` : kind === "refunds"
        ? Prisma.sql`AND w.type='REFUND'`
        : kind === "deposits"
          ? Prisma.sql`AND w.type='DEPOSIT'`
          : Prisma.empty;
    return Prisma.sql`WITH details AS (SELECT w.id,w."createdAt" AS at,COALESCE(o."publicId",w."referenceId") AS reference,w.type::text AS type,
      o.status::text AS status,s."displayName" AS service,o."serviceId",w.amount, NULL::numeric AS cost,NULL::numeric AS profit,u."displayName" AS customer
      FROM "WalletTransaction" w JOIN "Wallet" v ON v.id=w."walletId" JOIN "User" u ON u.id=v."userId"
      LEFT JOIN "Order" o ON w."referenceType"='ORDER' AND o.id=w."referenceId" LEFT JOIN "Service" s ON s.id=o."serviceId"
      WHERE w."createdAt">=${utc(range.start)} AND w."createdAt"<${utc(range.endExclusive)} ${type}
      ${options.serviceId ? Prisma.sql`AND o."serviceId"=${options.serviceId}` : Prisma.empty})`;
  }
  async exportRows(
    options: ReportOptions,
    view: string,
    write: (row: Row) => Promise<void>,
  ) {
    // A keyset async generator streams every matching row, without OFFSET or a hidden row limit.
    const range = this.range(options);
    const self = this;
    const rows = async (tx: Prisma.TransactionClient) => {
      if (
        view === "summary" ||
        view === "services" ||
        view === "supplier" ||
        view === "reconciliation"
      ) {
        const report = await self.overview(options);
        if (view === "services")
          for (const row of report.services) await write(row);
        else if (view === "reconciliation")
          await write({
            ...report.reconciliation,
            walletAsOfEnd: report.wallet.asOfEnd,
            currentWallet: report.wallet.current,
          });
        else if (view === "supplier") await write(report.supplier);
        else
          await write({
            ...report.summary,
            periodDeposits: report.flows.deposits,
            periodBonuses:report.flows.bonuses,
            periodRefunds: report.flows.refunds,
            periodCaptures: report.flows.captured,
            periodAdjustments: report.flows.adjustments,
          });
        return;
      }
      const query = self.detailQuery(
        range,
        options,
        options.kind ?? "transactions",
      );
      let lastAt: Date | null = null,
        lastId = "";
      while (true) {
        const batch: Row[] = await tx.$queryRaw<
          Row[]
        >(Prisma.sql`${query} SELECT * FROM details
          ${lastAt ? Prisma.sql`WHERE (at,id)>(${utc(lastAt)},${lastId})` : Prisma.empty} ORDER BY at,id LIMIT 1000`);
        if (!batch.length) return;
        for (const row of batch) await write(jsonRow(row));
        const last: Row = batch[batch.length - 1];
        lastAt = last.at instanceof Date ? last.at : new Date(String(last.at));
        lastId = String(last.id);
      }
    };
    if (view !== "details") return rows(this.db);
    await this.db.$transaction(rows, {
      isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
      timeout: 120000,
    });
  }
}
