-- CreateTable
CREATE TABLE "ActionCode" (
    "id" TEXT NOT NULL,
    "adminId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "target" TEXT NOT NULL,
    "codeHash" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "usedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ActionCode_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ActionCode_adminId_createdAt_idx" ON "ActionCode"("adminId", "createdAt");
