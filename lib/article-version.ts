import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type ArticleVersionSource = {
  id: string;
  title: string;
  titleHi: string | null;
  summary: string;
  summaryHi: string | null;
  content: string;
  contentHi: string | null;
  contentFormat: string;
  contentHiFormat: string;
  imageUrl: string | null;
  sourceName: string | null;
  sourceUrl: string | null;
  category: string;
  author: string;
  breaking: boolean;
  live: boolean;
  subscriberOnly: boolean;
  published: boolean;
  publishedHi: boolean;
  workflowStatus: string;
  scheduledAt: Date | null;
};

export async function createArticleVersion(
  article: ArticleVersionSource,
  createdBy: string | null,
  note?: string
) {
  const latest = await prisma.articleVersion.findFirst({
    where: { articleId: article.id },
    orderBy: { version: "desc" },
    select: { version: true }
  });
  await prisma.articleVersion.create({
    data: {
      articleId: article.id,
      version: (latest?.version || 0) + 1,
      snapshot: article as unknown as Prisma.InputJsonValue,
      createdBy,
      note: note || null
    }
  });
}
