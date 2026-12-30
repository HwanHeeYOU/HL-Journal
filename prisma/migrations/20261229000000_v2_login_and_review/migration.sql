-- AlterTable
ALTER TABLE "User" ADD COLUMN     "email" TEXT,
ADD COLUMN     "name" TEXT,
ADD COLUMN     "passwordHash" TEXT;

-- AlterTable
ALTER TABLE "JournalEntry" ADD COLUMN     "occurredOn" TEXT;

-- AlterTable
ALTER TABLE "CBTInsight" ADD COLUMN     "confirmedAt" TIMESTAMP(3),
ADD COLUMN     "confirmedText" TEXT;

-- AlterTable
ALTER TABLE "SavorResult" ADD COLUMN     "confirmedAt" TIMESTAMP(3),
ADD COLUMN     "confirmedText" TEXT;

-- AlterTable
ALTER TABLE "ReflectChoiceLog" ADD COLUMN     "routing" JSONB;

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "userId" TEXT NOT NULL,

    CONSTRAINT "Session_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Session_userId_idx" ON "Session"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- AddForeignKey
ALTER TABLE "Session" ADD CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

