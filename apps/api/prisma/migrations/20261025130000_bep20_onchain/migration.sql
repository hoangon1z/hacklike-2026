ALTER TABLE "DepositRequest" ADD COLUMN "verificationProvider" TEXT NOT NULL DEFAULT 'BINANCE',
ADD COLUMN "submittedTxHash" TEXT,
ADD COLUMN "senderAddress" TEXT;
CREATE UNIQUE INDEX "DepositRequest_submittedTxHash_key" ON "DepositRequest"("submittedTxHash");
