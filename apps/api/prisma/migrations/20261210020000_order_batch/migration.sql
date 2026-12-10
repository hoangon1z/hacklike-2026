CREATE TABLE "OrderBatch" ("id" TEXT PRIMARY KEY, "requestHash" TEXT NOT NULL);
ALTER TABLE "Order" ADD COLUMN "batchId" TEXT REFERENCES "OrderBatch"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX "Order_batchId_idx" ON "Order"("batchId");
