-- CreateEnum
CREATE TYPE "Mood" AS ENUM ('Anxious', 'Overwhelmed', 'Calm', 'Sad', 'Energetic', 'Hopeful', 'Happy', 'Angry', 'NotSure');

-- CreateEnum
CREATE TYPE "EntryStatus" AS ENUM ('DRAFT', 'IN_PROGRESS', 'COMPLETED');

-- CreateEnum
CREATE TYPE "ReflectDirection" AS ENUM ('SAVOR', 'REFRAME');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MoodCheckIn" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "mood" "Mood" NOT NULL,
    "emotionTags" TEXT[],
    "intensity" INTEGER NOT NULL DEFAULT 50,
    "note" TEXT,
    "emotionIntensities" JSONB,
    "userId" TEXT NOT NULL,

    CONSTRAINT "MoodCheckIn_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JournalEntry" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "mood" "Mood" NOT NULL,
    "tags" TEXT[],
    "status" "EntryStatus" NOT NULL DEFAULT 'DRAFT',
    "checkInId" TEXT,
    "direction" "ReflectDirection",
    "savorNote" TEXT,
    "crisisFlag" BOOLEAN NOT NULL DEFAULT false,
    "userId" TEXT NOT NULL,

    CONSTRAINT "JournalEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CBTInsight" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "entrySummary" TEXT NOT NULL,
    "bookInsights" JSONB NOT NULL,
    "entryId" TEXT NOT NULL,

    CONSTRAINT "CBTInsight_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SavorResult" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lensId" TEXT NOT NULL,
    "lensStatement" TEXT NOT NULL,
    "angle" TEXT NOT NULL,
    "frameworkIds" TEXT[],
    "reflectionLog" JSONB NOT NULL,
    "confirmedAnswer" TEXT,
    "entryId" TEXT NOT NULL,

    CONSTRAINT "SavorResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReflectChoiceLog" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "entryId" TEXT NOT NULL,
    "chosenDirection" "ReflectDirection" NOT NULL,
    "finalDirection" "ReflectDirection",
    "rejected" BOOLEAN NOT NULL DEFAULT false,
    "rejectReason" TEXT,
    "userId" TEXT NOT NULL,

    CONSTRAINT "ReflectChoiceLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MongleProfile" (
    "id" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "skinId" TEXT NOT NULL DEFAULT '',
    "equippedIds" TEXT[],
    "hiddenRoom" TEXT[],
    "customMode" BOOLEAN NOT NULL DEFAULT false,
    "userId" TEXT NOT NULL,

    CONSTRAINT "MongleProfile_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "JournalEntry_checkInId_key" ON "JournalEntry"("checkInId");

-- CreateIndex
CREATE UNIQUE INDEX "CBTInsight_entryId_key" ON "CBTInsight"("entryId");

-- CreateIndex
CREATE UNIQUE INDEX "SavorResult_entryId_key" ON "SavorResult"("entryId");

-- CreateIndex
CREATE UNIQUE INDEX "MongleProfile_userId_key" ON "MongleProfile"("userId");

-- AddForeignKey
ALTER TABLE "MoodCheckIn" ADD CONSTRAINT "MoodCheckIn_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalEntry" ADD CONSTRAINT "JournalEntry_checkInId_fkey" FOREIGN KEY ("checkInId") REFERENCES "MoodCheckIn"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JournalEntry" ADD CONSTRAINT "JournalEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CBTInsight" ADD CONSTRAINT "CBTInsight_entryId_fkey" FOREIGN KEY ("entryId") REFERENCES "JournalEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SavorResult" ADD CONSTRAINT "SavorResult_entryId_fkey" FOREIGN KEY ("entryId") REFERENCES "JournalEntry"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReflectChoiceLog" ADD CONSTRAINT "ReflectChoiceLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MongleProfile" ADD CONSTRAINT "MongleProfile_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

