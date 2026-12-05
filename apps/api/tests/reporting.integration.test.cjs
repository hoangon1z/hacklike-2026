// Run only against a disposable PostgreSQL database named reporting.
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { PrismaClient, Prisma } = require("@prisma/client");
const {
  BusinessReportService,
} = require("../dist/admin/business-report.service");
const url = process.env.REPORT_TEST_DATABASE_URL;
const enabled = !!url;
if (enabled && new URL(url).pathname !== "/reporting")
  throw new Error("Use a disposable database named reporting");
const db = enabled
  ? new PrismaClient({
      datasources: {
        db: {
          url: (() => {
            const value = new URL(url);
            value.searchParams.set("options", "-c timezone=Asia/Ho_Chi_Minh");
            return String(value);
          })(),
        },
      },
    })
  : null;
const reports = enabled ? new BusinessReportService(db) : null;
const opts = (
  from = "2026-11-10T00:00:00+07:00",
  to = "2026-11-10T23:59:59+07:00",
  extra = {},
) => ({ from, to, basis: "events", tz: "Asia/Ho_Chi_Minh", ...extra });
let user, service, wallet;
before(async () => {
  if (!enabled) return;
  user = await db.user.create({
    data: {
      email: `report-${Date.now()}@example.invalid`,
      passwordHash: "test",
      displayName: "Reporting test",
    },
  });
  wallet = await db.wallet.create({ data: { userId: user.id } });
  const category = await db.serviceCategory.create({
    data: { id: "report-category", name: "Test", slug: "report-test" },
  });
  service = await db.service.create({
    data: {
      id: "report-service",
      providerServiceId: "report-service",
      categoryId: category.id,
      providerName: "Service, not supplier",
      displayName: "Reporting test service",
      providerRate: 1,
      sellingRate: 2,
      min: 1,
      max: 10000,
    },
  });
  const tx = async (id, type, amount, at, referenceType = "ORDER") =>
    db.walletTransaction.create({
      data: {
        id,
        walletId: wallet.id,
        type,
        amount,
        balanceAfter: 0,
        referenceType,
        referenceId: id.split(":")[0],
        description: "fixture",
        idempotencyKey: id,
        createdAt: new Date(at),
      },
    });
  await tx("opening", "OPENING_BALANCE", 1000, "2019-01-01T00:00:00Z", "TEST");
  const makeOrder = async (id, created, captured, closed, cost) => {
    await db.order.create({
      data: {
        id,
        publicId: id,
        userId: user.id,
        serviceId: service.id,
        providerOrderId: id,
        idempotencyKey: id,
        link: "https://example.invalid",
        quantity: 1,
        providerRateSnapshot: cost,
        sellingRateSnapshot: captured,
        costAmount: cost,
        chargeAmount: captured,
        status: "COMPLETED",
        createdAt: new Date(created),
      },
    });
    await tx(`${id}:capture`, "ORDER_CAPTURE", -captured, created);
    await db.orderStatusHistory.create({
      data: { orderId: id, toStatus: "COMPLETED", createdAt: new Date(closed) },
    });
  };
  await makeOrder(
    "report-A",
    "2026-10-01T00:00:00+07:00",
    100.1,
    "2026-11-10T08:35:12.500+07:00",
    60.05,
  );
  await makeOrder(
    "report-B",
    "2026-11-10T08:36:00+07:00",
    50,
    "2026-11-10T08:40:00.999+07:00",
    30,
  );
  await makeOrder(
    "report-C",
    "2026-11-10T09:00:00+07:00",
    25,
    "2026-11-10T09:59:59.999+07:00",
    15,
  );
  await tx("report-A:refund", "REFUND", 20.02, "2026-11-11T12:00:00+07:00");
  await tx(
    "deposit",
    "DEPOSIT",
    25.25,
    "2026-11-10T09:59:59.999+07:00",
    "DEPOSIT",
  );
  for (let i = 0; i < 125; i++)
    await tx(
      `adjust-${i}`,
      "ADMIN_ADJUSTMENT",
      0.01,
      "2020-01-01T00:00:00Z",
      "TEST",
    );
  await db.wallet.update({
    where: { id: wallet.id },
    data: {
      balance: new Prisma.Decimal(1000)
        .sub(175.1)
        .add(20.02)
        .add(25.25)
        .add(1.25),
    },
  });
});
after(async () => {
  if (!enabled) return;
  await db.walletTransaction.deleteMany({ where: { walletId: wallet.id } });
  await db.orderStatusHistory.deleteMany({
    where: { order: { userId: user.id } },
  });
  await db.order.deleteMany({ where: { userId: user.id } });
  await db.wallet.delete({ where: { id: wallet.id } });
  await db.user.delete({ where: { id: user.id } });
  await db.service.delete({ where: { id: service.id } });
  await db.serviceCategory.delete({ where: { id: "report-category" } });
  await db.$disconnect();
});
test(
  "real SQL includes an older order at its precise close second, including fractional time",
  { skip: !enabled },
  async () => {
    const r = await reports.overview(
      opts("2026-11-10T08:35:12+07:00", "2026-11-10T08:35:12+07:00"),
    );
    assert.equal(r.summary.revenue, "100.1");
    assert.equal(r.summary.profit, "40.05");
    assert.equal(r.summary.completed, "1");
    const legacy = await reports.overview(
      opts("2026-11-10T08:35:12+07:00", "2026-11-10T08:35:12+07:00", {
        basis: "cohort",
      }),
    );
    assert.equal(legacy.summary.revenue, "0");
  },
);
test(
  "minute, 15 minutes, midnight, partial day, multi-month and multi-year ranges",
  { skip: !enabled },
  async () => {
    const cases = [
      ["2026-11-10T08:40:00+07:00", "2026-11-10T08:40:59+07:00", "50"],
      ["2026-11-10T08:30:00+07:00", "2026-11-10T08:44:59+07:00", "150.1"],
      ["2026-11-09T23:55:00+07:00", "2026-11-10T08:35:12+07:00", "100.1"],
      ["2026-11-10T08:35:13+07:00", "2026-11-10T10:00:00+07:00", "75"],
      ["2026-10-01T00:00:00+07:00", "2026-12-31T23:59:59+07:00", "155.08"],
      ["2019-01-01T00:00:00+07:00", "2026-12-31T23:59:59+07:00", "155.08"],
    ];
    for (const [from, to, expected] of cases) {
      const r = await reports.overview(opts(from, to));
      assert.equal(r.summary.revenue, expected, from);
    }
  },
);
test(
  "final second fractions reconcile in flows, chart, KPI and detail export",
  { skip: !enabled },
  async () => {
    const q = opts("2026-11-10T09:59:59+07:00", "2026-11-10T09:59:59+07:00");
    const r = await reports.overview(q);
    assert.equal(r.summary.revenue, "25");
    assert.equal(r.flows.deposits, "25.25");
    assert.equal(r.series.length, 1);
    assert.equal(r.series[0].revenue, r.summary.revenue);
    assert.equal(r.series[0].from, "2026-11-10T02:59:59.000Z");
    const rows = [];
    await reports.exportRows(
      { ...q, kind: "revenue" },
      "details",
      async (row) => rows.push(row),
    );
    assert.equal(rows.length, 1);
    assert.equal(String(rows[0].amount), r.summary.revenue);
  },
);
test(
  "later refunds are negative in refund period, not silently applied to an earlier event period",
  { skip: !enabled },
  async () => {
    const r = await reports.overview(
      opts("2026-11-11T00:00:00+07:00", "2026-11-11T23:59:59+07:00"),
    );
    assert.equal(r.summary.revenue, "-20.02");
    assert.equal(r.summary.profit, "-20.02");
    assert.equal(r.flows.refunds, "20.02");
    assert.equal(r.summary.completed, "0");
  },
);
test(
  "historical wallet liability is reconciled and different from current; mismatch yields N/A",
  { skip: !enabled },
  async () => {
    const r = await reports.overview(opts());
    assert.equal(r.wallet.reconciled, true);
    assert.equal(r.wallet.asOfEnd, "851.4");
    assert.equal(r.wallet.current, "871.42");
    await db.wallet.update({
      where: { id: wallet.id },
      data: { balance: { increment: 1 } },
    });
    const mismatch = await reports.overview(opts());
    assert.equal(mismatch.wallet.asOfEnd, null);
    await db.wallet.update({
      where: { id: wallet.id },
      data: { balance: { decrement: 1 } },
    });
  },
);
test(
  "empty historical period is valid, comparison zero baseline yields null percentage",
  { skip: !enabled },
  async () => {
    const r = await reports.overview(
      opts("2026-11-10T08:35:12+07:00", "2026-11-10T08:35:12+07:00", {
        compare: "previous",
      }),
    );
    assert.equal(r.comparison.delta.revenue.percentage, null);
    const empty = await reports.overview(
      opts("2001-01-01T00:00:00+07:00", "2001-01-01T23:59:59+07:00"),
    );
    assert.equal(empty.summary.revenue, "0");
    assert.equal(empty.series.length, 0);
  },
);
test(
  "all-time manual resolution is explicit, pagination stable and export contains every page",
  { skip: !enabled },
  async () => {
    const q = opts("2019-01-01T00:00:00+07:00", "2026-12-31T23:59:59+07:00", {
      kind: "transactions",
    });
    await assert.rejects(() =>
      reports.overview({ ...q, granularity: "minute" }),
    );
    const a = await reports.details({ ...q, page: 1 }),
      b = await reports.details({ ...q, page: 2 });
    assert.equal(a.rows.length, 50);
    assert.equal(b.rows.length, 50);
    assert.equal(
      a.rows.some((row) => b.rows.some((other) => other.id === row.id)),
      false,
    );
    const rows = [];
    await reports.exportRows(q, "details", async (row) => rows.push(row));
    assert.equal(rows.length, a.total);
    assert.ok(rows.length > 100);
  },
);
test(
  "unavailable pre-import wallet history is disclosed even when current ledger reconciles",
  { skip: !enabled },
  async () => {
    const imported = await db.legacyUserImport.create({
      data: {
        userId: user.id,
        email: user.email,
        legacyUsername: "report-old",
        openingBalance: 1000,
        historicalDeposited: 1000,
        legacyCreatedAt: new Date("2018-01-01T00:00:00Z"),
        importedAt: new Date("2026-11-11T00:00:00Z"),
        rowHash: "test",
        sourceHash: "test",
      },
    });
    try {
      const r = await reports.overview(opts());
      assert.equal(r.wallet.reconciled, true);
      assert.equal(r.wallet.asOfEnd, null);
      assert.match(r.wallet.historicalUnavailableReason, /hệ thống cũ/);
    } finally {
      await db.legacyUserImport.delete({ where: { id: imported.id } });
    }
  },
);
test(
  "per-wallet mismatches cannot cancel each other in liability reconciliation",
  { skip: !enabled },
  async () => {
    const other = await db.user.create({
      data: {
        email: `report-offset-${Date.now()}@example.invalid`,
        displayName: "Test offset",
        passwordHash: "test",
        wallet: { create: { balance: -1 } },
      },
      include: { wallet: true },
    });
    await db.wallet.update({
      where: { id: wallet.id },
      data: { balance: { increment: 1 } },
    });
    try {
      const r = await reports.overview(opts());
      assert.equal(r.wallet.reconciled, false);
      assert.equal(r.wallet.asOfEnd, null);
    } finally {
      await db.wallet.update({
        where: { id: wallet.id },
        data: { balance: { decrement: 1 } },
      });
      await db.wallet.delete({ where: { id: other.wallet.id } });
      await db.user.delete({ where: { id: other.id } });
    }
  },
);
