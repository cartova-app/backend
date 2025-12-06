-- AlterTable
ALTER TABLE "Store" ADD COLUMN     "allowedCurrencies" TEXT[] DEFAULT ARRAY['EGP']::TEXT[],
ADD COLUMN     "defaultCurrency" TEXT NOT NULL DEFAULT 'EGP';
