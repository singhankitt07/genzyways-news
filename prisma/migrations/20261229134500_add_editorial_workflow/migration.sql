ALTER TABLE "Article"
ADD COLUMN IF NOT EXISTS "workflowStatus" TEXT NOT NULL DEFAULT 'DRAFT',
ADD COLUMN IF NOT EXISTS "scheduledAt" TIMESTAMP(3),
ADD COLUMN IF NOT EXISTS "submittedAt" TIMESTAMP(3),
ADD COLUMN IF NOT EXISTS "approvedAt" TIMESTAMP(3),
ADD COLUMN IF NOT EXISTS "approvedBy" TEXT,
ADD COLUMN IF NOT EXISTS "publishedAt" TIMESTAMP(3);

CREATE TABLE IF NOT EXISTS "ArticleVersion" (
    "id" TEXT NOT NULL,
    "articleId" TEXT NOT NULL,
    "version" INTEGER NOT NOT NULL,
    "snapshot" JSONB NOT NULL,
    "createdBy" TEXT,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ArticleVersion_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "ArticleVersion_articleId_version_key" ON "ArticleVersion"("articleId", "version");
CREATE INDEX IF NOT EXISTS "ArticleVersion_articleId_createdAt_idx" ON "ArticleVersion"("articleId", "createdAt");

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'ArticleVersion_articleId_fkey'
          AND conrelid = '"ArticleVersion"'::regclass
    ) THEN
        ALTER TABLE "ArticleVersion"
        ADD CONSTRAINT "ArticleVersion_articleId_fkey"
        FOREIGN KEY ("articleId") REFERENCES "Article"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

UPDATE "Article"
SET "workflowStatus" = CASE WHEN "published" = true THEN 'PUBLISHED' ELSE 'DRAFT' END,
    "publishedAt" = CASE WHEN "published" = true THEN "updatedAt" ELSE NULL END;
