require("reflect-metadata");
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { Prisma } = require("@prisma/client");
const { plainToInstance } = require("class-transformer");
const { validate } = require("class-validator");
const {
  depositPromotion,
  depositBonus,
} = require("../dist/wallets/deposit-promotion");
const { UpdateSettingsDto } = require("../dist/admin/dto/update-settings.dto");
const values = {
  DEPOSIT_PROMOTION_ENABLED: true,
  DEPOSIT_PROMOTION_DAYS: 3,
  DEPOSIT_PROMOTION_PERCENT: 5,
};
test("Vietnam calendar month includes midnight day 1 through final millisecond day 3", () => {
  for (const [time, active] of [
    ["2026-10-31T16:59:59.999Z", false],
    ["2026-10-31T17:00:00Z", true],
    ["2026-11-03T16:59:59.999Z", true],
    ["2026-11-03T17:00:00Z", false],
    ["2026-11-30T17:00:00Z", true],
    ["2028-02-29T17:00:00Z", true],
  ]) {
    const promo = depositPromotion(values, new Date(time));
    assert.equal(promo.active, active, time);
    assert.equal(promo.timezone, "Asia/Ho_Chi_Minh");
  }
});
test("promotion is disabled by default; malformed settings and zero percent never grant credit", () => {
  assert.equal(depositPromotion({}).enabled, false);
  for (const patch of [
    { DEPOSIT_PROMOTION_ENABLED: false },
    { DEPOSIT_PROMOTION_DAYS: 0 },
    { DEPOSIT_PROMOTION_DAYS: 32 },
    { DEPOSIT_PROMOTION_DAYS: 1.5 },
    { DEPOSIT_PROMOTION_PERCENT: 101 },
    { DEPOSIT_PROMOTION_PERCENT: -5 },
    { DEPOSIT_PROMOTION_PERCENT: "5" },
    { DEPOSIT_PROMOTION_PERCENT: 5.555 },
    { DEPOSIT_PROMOTION_PERCENT: 0 },
  ])
    assert.equal(
      depositPromotion(
        { ...values, ...patch },
        new Date("2026-11-01T00:00:00Z"),
      ).active,
      false,
    );
});
test("bonuses use exact decimal arithmetic and round down to 0.01 VND", () => {
  const promo = depositPromotion(values, new Date("2026-11-01T00:00:00Z"));
  assert.equal(
    depositBonus(new Prisma.Decimal(100000), promo).toFixed(2),
    "5000.00",
  );
  assert.equal(
    depositBonus(new Prisma.Decimal("100.19"), promo).toFixed(2),
    "5.00",
  );
  assert.equal(
    depositBonus(new Prisma.Decimal("100000"), {
      ...promo,
      percent: 5.25,
    }).toFixed(2),
    "5250.00",
  );
});
test("admin settings reject invalid/null values and accept configurable periods/percentages", async () => {
  for (const data of [
    { depositPromotionDays: 0 },
    { depositPromotionDays: 32 },
    { depositPromotionDays: 3.5 },
    { depositPromotionPercent: 100.01 },
    { depositPromotionPercent: -1 },
    { depositPromotionPercent: 5.555 },
    { depositPromotionPercent: null },
    { depositPromotionEnabled: "true" },
    { depositPromotionEnabled: null },
  ])
    assert.ok(
      (await validate(plainToInstance(UpdateSettingsDto, data))).length,
      JSON.stringify(data),
    );
  assert.equal(
    (
      await validate(
        plainToInstance(UpdateSettingsDto, {
          depositPromotionEnabled: true,
          depositPromotionDays: 3,
          depositPromotionPercent: 5.25,
        }),
      )
    ).length,
    0,
  );
});
