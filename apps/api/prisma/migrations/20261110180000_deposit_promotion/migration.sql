-- Separate promotional credit from real customer deposits.
ALTER TYPE "WalletTransactionType" ADD VALUE 'DEPOSIT_BONUS';
