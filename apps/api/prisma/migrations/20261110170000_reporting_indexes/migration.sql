-- Range scans, stable detail pagination and lookup of immutable order movements.
CREATE INDEX "WalletTransaction_createdAt_id_idx" ON "WalletTransaction"("createdAt", "id");
CREATE INDEX "WalletTransaction_referenceType_referenceId_createdAt_idx" ON "WalletTransaction"("referenceType", "referenceId", "createdAt");
CREATE INDEX "Order_createdAt_id_idx" ON "Order"("createdAt", "id");
CREATE INDEX "OrderStatusHistory_toStatus_createdAt_orderId_idx" ON "OrderStatusHistory"("toStatus", "createdAt", "orderId");
