-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "salePrice" DECIMAL(10,2),
ADD COLUMN     "showPrice" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "stock" INTEGER;
