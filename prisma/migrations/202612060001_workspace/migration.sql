-- CreateTable
CREATE TABLE "JourneyUser" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "hash" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "goal" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "JourneyUser_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JourneySession" (
    "token" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expires" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JourneySession_pkey" PRIMARY KEY ("token")
);

-- CreateTable
CREATE TABLE "JourneyAttempt" (
    "key" TEXT NOT NULL,
    "count" INTEGER NOT NULL,
    "since" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JourneyAttempt_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "JourneyEntry" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "day" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "data" JSONB NOT NULL,
    "parentId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "JourneyEntry_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "JourneyUser_email_key" ON "JourneyUser"("email");

-- CreateIndex
CREATE INDEX "JourneySession_userId_idx" ON "JourneySession"("userId");

-- CreateIndex
CREATE INDEX "JourneyEntry_userId_kind_day_idx" ON "JourneyEntry"("userId", "kind", "day");

-- CreateIndex
CREATE INDEX "JourneyEntry_userId_title_idx" ON "JourneyEntry"("userId", "title");

-- CreateIndex
CREATE UNIQUE INDEX "JourneyEntry_id_userId_key" ON "JourneyEntry"("id", "userId");

-- AddForeignKey
ALTER TABLE "JourneySession" ADD CONSTRAINT "JourneySession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "JourneyUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JourneyEntry" ADD CONSTRAINT "JourneyEntry_parentId_userId_fkey" FOREIGN KEY ("parentId", "userId") REFERENCES "JourneyEntry"("id", "userId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "JourneyEntry" ADD CONSTRAINT "JourneyEntry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "JourneyUser"("id") ON DELETE CASCADE ON UPDATE CASCADE;

CREATE UNIQUE INDEX "journey_one_journal_day" ON "JourneyEntry" ("userId","day") WHERE kind = 'journal';