-- AlterTable
ALTER TABLE "Store" ADD COLUMN     "type" TEXT NOT NULL DEFAULT 'ecommerce',
ALTER COLUMN "domain" DROP NOT NULL;
