const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  USER_HISTORY_RETENTION_DAYS,
  getUserHistoryCutoffDate,
  userVisibleOrderWhere,
  userVisibleDepositWhere,
} = require("../dist/shared/user-history-retention");

test("USER_HISTORY_RETENTION_DAYS defaults to 15 days", () => {
  assert.equal(USER_HISTORY_RETENTION_DAYS, 15);
});

test("getUserHistoryCutoffDate returns exact timestamp 15 days earlier", () => {
  const now = new Date("2026-12-16T10:00:00.000Z");
  const cutoff = getUserHistoryCutoffDate(now);
  assert.equal(cutoff.toISOString(), "2026-12-01T10:00:00.000Z");
});

test("userVisibleOrderWhere filters to last 15 days while keeping SCHEDULED orders", () => {
  const now = new Date("2026-12-16T10:00:00.000Z");
  const where = userVisibleOrderWhere(now);
  assert.deepEqual(where, {
    OR: [
      { createdAt: { gte: new Date("2026-12-01T10:00:00.000Z") } },
      { status: "SCHEDULED" },
    ],
  });
});

test("userVisibleDepositWhere filters deposit history to last 15 days", () => {
  const now = new Date("2026-12-16T10:00:00.000Z");
  const where = userVisibleDepositWhere(now);
  assert.deepEqual(where, {
    createdAt: { gte: new Date("2026-12-01T10:00:00.000Z") },
  });
});
