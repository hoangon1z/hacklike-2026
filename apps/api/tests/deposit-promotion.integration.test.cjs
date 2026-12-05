require("reflect-metadata");
const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { PrismaClient, Prisma } = require("@prisma/client");
const { WalletsService } = require("../dist/wallets/wallets.service");
const { PaymentsService } = require("../dist/payments/payments.service");
const {
  BusinessReportService,
} = require("../dist/admin/business-report.service");
const url = process.env.REPORT_TEST_DATABASE_URL,
  enabled = !!url;
if (enabled && new URL(url).pathname !== "/reporting")
  throw new Error("Disposable database named reporting required");
const db = enabled ? new PrismaClient({ datasources: { db: { url } } }) : null,
  wallets = new WalletsService();
const ids = [];
async function account() {
  const u = await db.user.create({
    data: {
      email: `promo-${randomUUID()}@example.invalid`,
      displayName: "Promotion test",
      passwordHash: "test",
      wallet: { create: {} },
    },
    include: { wallet: true },
  });
  ids.push(u.id);
  return u;
}
async function settings(enabled = true, percent = 5) {
  for (const [key, value] of Object.entries({
    DEPOSIT_PROMOTION_ENABLED: enabled,
    DEPOSIT_PROMOTION_DAYS: 31,
    DEPOSIT_PROMOTION_PERCENT: percent,
  }))
    await db.systemSetting.upsert({
      where: { key },
      create: { key, value },
      update: { value },
    });
}
before(async () => {
  if (enabled) await settings();
});
after(async () => {
  if (!enabled) return;
  await db.walletTransaction.deleteMany({
    where: { wallet: { userId: { in: ids } } },
  });
  await db.depositRequest.deleteMany({ where: { userId: { in: ids } } });
  await db.wallet.deleteMany({ where: { userId: { in: ids } } });
  await db.user.deleteMany({ where: { id: { in: ids } } });
  await db.systemSetting.deleteMany({
    where: { key: { startsWith: "DEPOSIT_PROMOTION_" } },
  });
  await db.$disconnect();
});
test(
  "deposit and bonus are distinct immutable credits, and replay after settings change gives no extra bonus",
  { skip: !enabled },
  async () => {
    const u = await account();
    await settings();
    const key = "test:" + randomUUID();
    await db.$transaction((tx) =>
      wallets.deposit(
        tx,
        u.id,
        new Prisma.Decimal(100000),
        "test-request",
        key,
      ),
    );
    const rows = await db.walletTransaction.findMany({
      where: { walletId: u.wallet.id },
    });
    assert.equal(rows.length, 2);
    const base = rows.find((r) => r.type === "DEPOSIT"),
      bonus = rows.find((r) => r.type === "DEPOSIT_BONUS");
    assert.equal(String(base.amount), "100000");
    assert.equal(String(base.balanceAfter), "100000");
    assert.equal(String(bonus.amount), "5000");
    assert.equal(String(bonus.balanceAfter), "105000");
    assert.match(bonus.description, /5%/);
    await settings(true, 10);
    await db.$transaction((tx) =>
      wallets.deposit(
        tx,
        u.id,
        new Prisma.Decimal(100000),
        "test-request",
        key,
      ),
    );
    assert.equal(
      String(
        (await db.wallet.findUnique({ where: { id: u.wallet.id } })).balance,
      ),
      "105000",
    );
  },
);
test(
  "concurrent duplicate webhook credits base and bonus exactly once",
  { skip: !enabled },
  async () => {
    const u = await account();
    await settings();
    const key = "race:" + randomUUID();
    await Promise.all(
      [1, 2, 3].map(() =>
        db.$transaction((tx) =>
          wallets.deposit(
            tx,
            u.id,
            new Prisma.Decimal(100000),
            "race-request",
            key,
          ),
        ),
      ),
    );
    assert.equal(
      await db.walletTransaction.count({ where: { walletId: u.wallet.id } }),
      2,
    );
    assert.equal(
      String(
        (await db.wallet.findUnique({ where: { id: u.wallet.id } })).balance,
      ),
      "105000",
    );
  },
);
test(
  "failure writing bonus rolls back base, bonus and wallet update together",
  { skip: !enabled },
  async () => {
    const u = await account();
    await settings();
    await assert.rejects(
      () =>
        db.$transaction(async (tx) => {
          const original = tx.walletTransaction;
          await wallets.deposit(
            {
              $queryRaw: tx.$queryRaw.bind(tx),
              wallet: tx.wallet,
              systemSetting: tx.systemSetting,
              walletTransaction: {
                findUnique: (args) => original.findUnique(args),
                create: (args) => {
                  if (args.data.type === "DEPOSIT_BONUS")
                    throw new Error("injected bonus failure");
                  return original.create(args);
                },
              },
            },
            u.id,
            new Prisma.Decimal(100000),
            "rollback",
            "rollback:" + randomUUID(),
          );
        }),
      /injected bonus failure/,
    );
    assert.equal(
      await db.walletTransaction.count({ where: { walletId: u.wallet.id } }),
      0,
    );
    assert.equal(
      String(
        (await db.wallet.findUnique({ where: { id: u.wallet.id } })).balance,
      ),
      "0",
    );
  },
);
test(
  "disabled promotion credits only the actual deposit",
  { skip: !enabled },
  async () => {
    const u = await account();
    await settings(false);
    await db.$transaction((tx) =>
      wallets.deposit(
        tx,
        u.id,
        new Prisma.Decimal(100000),
        "disabled",
        "disabled:" + randomUUID(),
      ),
    );
    assert.equal(
      await db.walletTransaction.count({ where: { walletId: u.wallet.id } }),
      1,
    );
    assert.equal(
      String(
        (await db.wallet.findUnique({ where: { id: u.wallet.id } })).balance,
      ),
      "100000",
    );
  },
);
test(
  "partial banking credits reward only credited principal and list bonus separately",
  { skip: !enabled },
  async () => {
    const u = await account();
    await settings();
    const request = await db.depositRequest.create({
      data: {
        publicId: "PROMO-" + randomUUID(),
        userId: u.id,
        method: "BANKING",
        status: "COMPLETED",
        requestedVnd: 100000,
        creditedVnd: 100000,
        expiresAt: new Date(Date.now() + 60000),
      },
    });
    await db.$transaction((tx) =>
      wallets.deposit(
        tx,
        u.id,
        new Prisma.Decimal(40000),
        request.id,
        "partial1:" + request.id,
      ),
    );
    await db.$transaction((tx) =>
      wallets.deposit(
        tx,
        u.id,
        new Prisma.Decimal(60000),
        request.id,
        "partial2:" + request.id,
      ),
    );
    const service = new PaymentsService(
      db,
      wallets,
      {},
      { serialize: (value) => value },
    );
    const [item] = await service.list(u.id);
    assert.equal(item.bonusVnd, "5000");
    assert.equal(String(item.creditedVnd), "100000");
    const depositTotal = await db.walletTransaction.aggregate({
      where: { walletId: u.wallet.id, type: "DEPOSIT" },
      _sum: { amount: true },
    });
    assert.equal(String(depositTotal._sum.amount), "100000");
    const report = await new BusinessReportService(db).overview({
      from: "2020-01-01T00:00:00Z",
      to: "2099-01-01T00:00:00Z",
    });
    assert.ok(new Prisma.Decimal(report.flows.bonuses).gt(0));
    assert.equal(report.wallet.reconciled, true);
  },
);
test(
  "admin configuration persists and public capability reads the same promotion without enabling it by default",
  { skip: !enabled },
  async () => {
    const { AdminController } = require("../dist/admin/admin.controller");
    const { HealthController } = require("../dist/health.controller");
    await db.systemSetting.deleteMany({
      where: { key: { startsWith: "DEPOSIT_PROMOTION_" } },
    });
    const config = { get: () => undefined },
      admin = new AdminController(db, null, null, config, null, wallets, null);
    const initial = await admin.settings();
    assert.equal(initial.data.depositPromotionEnabled, false);
    assert.equal(initial.data.depositPromotionDays, 3);
    assert.equal(initial.data.depositPromotionPercent, 5);
    await admin.updateSettings({
      depositPromotionEnabled: true,
      depositPromotionDays: 3,
      depositPromotionPercent: 5.25,
    });
    const saved = await admin.settings();
    assert.equal(saved.data.depositPromotionPercent, 5.25);
    assert.equal(saved.data.depositPromotionEnabled, true);
    const health = new HealthController(db, config, {
      networks: async () => [],
    });
    const publicConfig = await health.capabilities();
    assert.equal(publicConfig.data.timezone, "Asia/Ho_Chi_Minh");
    assert.equal(publicConfig.data.depositPromotion.percent, 5.25);
    assert.equal(publicConfig.data.depositPromotion.enabled, true);
  },
);
