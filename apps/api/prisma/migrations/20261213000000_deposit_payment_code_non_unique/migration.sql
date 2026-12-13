-- DropIndex
DROP INDEX IF EXISTS "DepositRequest_paymentCode_key";

-- CreateIndex
CREATE INDEX IF NOT EXISTS "DepositRequest_paymentCode_idx" ON "DepositRequest"("paymentCode");
