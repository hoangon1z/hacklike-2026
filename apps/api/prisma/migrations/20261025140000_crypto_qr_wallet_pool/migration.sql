ALTER TYPE "DepositMethod" ADD VALUE IF NOT EXISTS 'USDT_ERC20';
ALTER TYPE "DepositMethod" ADD VALUE IF NOT EXISTS 'USDT_POLYGON';
CREATE TABLE "CryptoReceivingWallet" (
 "id" TEXT NOT NULL PRIMARY KEY, "label" TEXT NOT NULL, "network" TEXT NOT NULL,
 "address" TEXT NOT NULL, "enabled" BOOLEAN NOT NULL DEFAULT true,
 "assignedUserId" TEXT REFERENCES "User"("id"), "scannedBlock" BIGINT,
 "checkedAt" TIMESTAMP(3), "lastError" TEXT, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "CryptoReceivingWallet_network_address_key" ON "CryptoReceivingWallet"("network","address");
CREATE INDEX "CryptoReceivingWallet_assignedUserId_network_idx" ON "CryptoReceivingWallet"("assignedUserId","network");
ALTER TABLE "DepositRequest" ADD COLUMN "receivingWalletId" TEXT REFERENCES "CryptoReceivingWallet"("id"), ADD COLUMN "fromBlock" BIGINT, ADD COLUMN "throughBlock" BIGINT;
CREATE INDEX "DepositRequest_receivingWalletId_fromBlock_idx" ON "DepositRequest"("receivingWalletId","fromBlock");
