-- AlterTable
ALTER TABLE "Admin" ADD COLUMN     "passwordLeaked" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "passwordWeak" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "securityEmailAt" TIMESTAMP(3);
