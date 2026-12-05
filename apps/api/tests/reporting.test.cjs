const test = require("node:test");
const assert = require("node:assert/strict");
const {
  resolveReportRange,
  comparisonRange,
  chartResolution,
  shiftCalendar,
} = require("../dist/admin/reporting-range");
const { csvCell } = require("../dist/admin/finance.controller");
const precise = (from, to) =>
  resolveReportRange({ from, to, tz: "Asia/Ho_Chi_Minh" });
test("precise half-open ranges retain every subsecond in the final selected second", () => {
  const range = precise(
    "2026-11-10T14:15:20+07:00",
    "2026-11-10T14:45:50+07:00",
  );
  assert.equal(range.start.toISOString(), "2026-11-10T07:15:20.000Z");
  assert.equal(range.endExclusive.toISOString(), "2026-11-10T07:45:51.000Z");
  assert.ok(new Date("2026-11-10T07:45:50.999Z") < range.endExclusive);
  assert.equal(
    precise(
      "2026-11-10T08:00:00+07:00",
      "2026-11-10T08:00:59+07:00",
    ).endExclusive.getTime() - new Date("2026-11-10T01:00:00Z").getTime(),
    60000,
  );
});
test("invalid calendars, local timestamps, unsupported timezone and reversed ranges fail", () => {
  for (const value of [
    "2026-02-30T10:00:00+07:00",
    "2026-11-10T24:00:00+07:00",
    "2026-11-10T10:00:00",
    "bad",
  ])
    assert.throws(() => precise(value, value));
  assert.throws(() => precise("2026-11-10T10:00:01Z", "2026-11-10T10:00:00Z"));
  assert.throws(() => resolveReportRange({ tz: "America/New_York" }));
});
test("all quick presets and unrestricted multi-year ranges resolve", () => {
  const now = new Date("2026-11-10T09:24:03Z");
  for (const period of [
    "today",
    "yesterday",
    "15m",
    "30m",
    "1h",
    "6h",
    "12h",
    "24h",
    "7d",
    "30d",
    "thisWeek",
    "lastWeek",
    "thisMonth",
    "lastMonth",
    "thisQuarter",
    "lastQuarter",
    "thisYear",
    "lastYear",
    "all",
  ]) {
    const r = resolveReportRange({ period }, now);
    assert.ok(r.start < r.endExclusive, period);
  }
  const r = precise("2000-01-01T00:00:00+07:00", "2026-12-31T23:59:59+07:00");
  assert.equal(chartResolution(r), "year");
  assert.throws(() => chartResolution(r, "minute"));
  assert.equal(
    chartResolution(
      precise("2026-11-10T08:00:00+07:00", "2026-11-10T08:14:59+07:00"),
    ),
    "minute",
  );
});
test("comparison previous interval has identical duration and calendar shifts clamp", () => {
  const r = precise("2026-11-10T08:35:12+07:00", "2026-11-10T11:47:30+07:00"),
    c = comparisonRange(r, "previous");
  assert.equal(c.endExclusive.getTime(), r.start.getTime());
  assert.equal(c.endExclusive - c.start, r.endExclusive - r.start);
  assert.equal(
    shiftCalendar(new Date("2024-03-31T03:00:00Z"), -1).toISOString(),
    "2024-02-29T03:00:00.000Z",
  );
  assert.equal(
    comparisonRange(
      precise("2024-02-29T00:00:00+07:00", "2024-02-29T23:59:59+07:00"),
      "year",
    ).endExclusive.toISOString(),
    "2023-02-28T17:00:00.000Z",
  );
});
test("CSV quotes content and prevents spreadsheet formulas without damaging money", () => {
  assert.equal(csvCell('a,"b"'), '"a,""b"""');
  assert.equal(csvCell("=1+1"), '"\'=1+1"');
  assert.equal(csvCell("-12.34"), '"-12.34"');
});
