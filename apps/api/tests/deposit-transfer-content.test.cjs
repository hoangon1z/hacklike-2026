const { test } = require("node:test");
const assert = require("node:assert/strict");
const { Prisma } = require("@prisma/client");
const {
  formatDepositTransferContent,
  matchesTransferContent,
  pickMatchingDepositCandidate,
} = require("../dist/payments/deposit-transfer-content");

test("formatDepositTransferContent strips Vietnamese diacritics and appends chuyen tien", () => {
  assert.equal(
    formatDepositTransferContent("Nguyễn Văn Đạt"),
    "Nguyen Van Dat chuyen tien",
  );
  assert.equal(
    formatDepositTransferContent("  Trần   Thị   Ánh  "),
    "Tran Thi Anh chuyen tien",
  );
  assert.equal(
    formatDepositTransferContent("", "minh.nguyen@example.com"),
    "minh nguyen chuyen tien",
  );
  assert.equal(
    formatDepositTransferContent("!!!", ""),
    "Khach hang chuyen tien",
  );
});

test("matchesTransferContent matches inside bank transfer descriptions case- and accent-insensitively", () => {
  assert.equal(
    matchesTransferContent(
      "MBVCB.123456.NGUYEN VAN DAT CHUYEN TIEN.CT tu 012345",
      "Nguyen Van Dat chuyen tien",
    ),
    true,
  );
  assert.equal(
    matchesTransferContent(
      "MBVCB.123456.TRAN VAN ANH CHUYEN TIEN",
      "Nguyen Van Dat chuyen tien",
    ),
    false,
  );
});

test("pickMatchingDepositCandidate prefers exact amount and same user latest request", () => {
  const candidates = [
    {
      id: "dep-200-new",
      userId: "u1",
      status: "WAITING",
      paymentCode: "Nguyen Van Dat chuyen tien",
      requestedVnd: new Prisma.Decimal(200000),
      creditedVnd: null,
      createdAt: new Date("2026-12-13T10:05:00Z"),
    },
    {
      id: "dep-200-old",
      userId: "u1",
      status: "WAITING",
      paymentCode: "Nguyen Van Dat chuyen tien",
      requestedVnd: new Prisma.Decimal(200000),
      creditedVnd: null,
      createdAt: new Date("2026-12-13T10:00:00Z"),
    },
    {
      id: "dep-100",
      userId: "u1",
      status: "WAITING",
      paymentCode: "Nguyen Van Dat chuyen tien",
      requestedVnd: new Prisma.Decimal(100000),
      creditedVnd: null,
      createdAt: new Date("2026-12-13T10:06:00Z"),
    },
  ];
  const picked = pickMatchingDepositCandidate(
    candidates,
    "VCB 999 NGUYEN VAN DAT CHUYEN TIEN",
    new Prisma.Decimal(200000),
  );
  assert.equal(picked?.id, "dep-200-new");
});

test("pickMatchingDepositCandidate returns null when two distinct users tie on name and amount", () => {
  const candidates = [
    {
      id: "dep-u1",
      userId: "u1",
      status: "WAITING",
      paymentCode: "Nguyen Van A chuyen tien",
      requestedVnd: new Prisma.Decimal(100000),
      creditedVnd: null,
      createdAt: new Date("2026-12-13T10:05:00Z"),
    },
    {
      id: "dep-u2",
      userId: "u2",
      status: "WAITING",
      paymentCode: "Nguyen Van A chuyen tien",
      requestedVnd: new Prisma.Decimal(100000),
      creditedVnd: null,
      createdAt: new Date("2026-12-13T10:04:00Z"),
    },
  ];
  const picked = pickMatchingDepositCandidate(
    candidates,
    "NGUYEN VAN A CHUYEN TIEN",
    new Prisma.Decimal(100000),
  );
  assert.equal(picked, null);
});
