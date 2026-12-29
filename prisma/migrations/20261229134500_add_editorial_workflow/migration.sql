ALTER TABLE "Article"
ADD COLUMN "workflowStatus" TEXT NOT NULL DEFAULT 'DRAFT',
ADD COLUMN "scheduledAt" TIMESTAMP(3),
ADD COLUMN "submittedAt" TIMESTAMP(3),
ADD COLUMN "approvedAt" TIMESTAMP(3),
ADD COLUMN "approvedBy" TEXT,
ADD COLUMN "publishedAt" TIMESTAMP(3);

CREATE TABLE "ArticleVersion" (
    "id" TEXT NOT NULL,
    "articleId" TEXT NOT NULL,
    "version" INTEGER NOT NOT NULL,
    "snapshot" JSONB NOT NULL,
    "createdBy" TEXT,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ArticleVersion_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ArticleVersion_articleId_version_key" ON "ArticleVersion"("articleId", "version");
CREATE INDEX "ArticleVersion_articleId_createdAt_idx" ON "ArticleVersion"("articleId", "createdAt");

ALTER TABLE "ArticleVersion"
ADD CONSTRAINT "ArticleVersion_articleId_fkey"
FOREIGN KEY ("articleId") REFERENCES "Article"("id") ON DELETE CASCADE ON UPDATE CASCADE;

UPDATE "Article"
SET "workflowStatus" = CASE WHEN "published" = true THEN 'PUBLISHED' ELSE 'DRAFT' END,
    "publishedAt" = CASE WHEN "published" = true THEN "updatedAt" ELSE NULL END;
