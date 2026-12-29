import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, hasStaffRole } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { createArticleVersion } from "@/lib/article-version";
import { isArticleWorkflowStatus } from "@/lib/article-workflow";
import { prisma } from "@/lib/prisma";
import { normalizeArticleContent } from "@/lib/article-content";

function slugify(title: string) {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .slice(0, 80);
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!hasStaffRole(session, ["ADMIN", "EDITOR"])) return NextResponse.json({ error: "Editor access required" }, { status: 403 });

  const articles = await prisma.article.findMany({ orderBy: { createdAt: "desc" }, include: { media: { orderBy: [{ paragraphIndex: "asc" }, { sortOrder: "asc" }] } } });
  return NextResponse.json(articles);
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!hasStaffRole(session, ["ADMIN", "EDITOR"])) return NextResponse.json({ error: "Editor access required" }, { status: 403 });

  const body = await req.json();
  const { title, titleHi, summary, summaryHi, content, contentHi, category, imageUrl, sourceName, sourceUrl, author, breaking, live, subscriberOnly, published, publishedHi } = body;
  const requestedStatus = isArticleWorkflowStatus(body.workflowStatus) ? body.workflowStatus : null;
  const scheduledAt = typeof body.scheduledAt === "string" && body.scheduledAt.trim()
    ? new Date(body.scheduledAt)
    : null;
  const workflowStatus = requestedStatus || (published ? "PUBLISHED" : scheduledAt ? "SCHEDULED" : "DRAFT");
  const articleContent = normalizeArticleContent(content, body.contentFormat);
  const hindiContent = typeof contentHi === "string" && contentHi.trim() ? normalizeArticleContent(contentHi, body.contentHiFormat) : null;
  const media = Array.isArray(body.media) ? body.media : [];

  if (!title || !summary || !articleContent || (contentHi && !hindiContent) || (publishedHi && (!titleHi?.trim() || !summaryHi?.trim() || !hindiContent)) || !category) {
    return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
  }

  let slug = slugify(title);
  const existing = await prisma.article.findUnique({ where: { slug } });
  if (existing) slug = `${slug}-${Date.now().toString(36)}`;

  const article = await prisma.article.create({
    data: {
      title,
      titleHi: typeof titleHi === "string" ? titleHi.trim().slice(0, 240) || null : null,
      slug,
      summary,
      summaryHi: typeof summaryHi === "string" ? summaryHi.trim().slice(0, 1000) || null : null,
      content: articleContent.content,
      contentFormat: articleContent.format,
      contentHi: hindiContent?.content || null,
      contentHiFormat: hindiContent?.format || "MARKDOWN",
      category,
      imageUrl: imageUrl || null,
      sourceName: typeof sourceName === "string" ? sourceName.trim().slice(0, 120) || null : null,
      sourceUrl: typeof sourceUrl === "string" && /^https?:\/\//i.test(sourceUrl.trim()) ? sourceUrl.trim().slice(0, 500) : null,
      author: author || "Staff Reporter",
      breaking: !!breaking,
      live: !!live,
      subscriberOnly: !!subscriberOnly,
      published: !!published,
      publishedHi: !!publishedHi,
      workflowStatus,
      scheduledAt: scheduledAt && !Number.isNaN(scheduledAt.getTime()) ? scheduledAt : null,
      submittedAt: workflowStatus === "IN_REVIEW" || workflowStatus === "APPROVED" || workflowStatus === "PUBLISHED" ? new Date() : null,
      approvedAt: workflowStatus === "APPROVED" || workflowStatus === "PUBLISHED" ? new Date() : null,
      approvedBy: workflowStatus === "APPROVED" || workflowStatus === "PUBLISHED" ? (session?.user as { id?: string } | undefined)?.id || null : null,
      publishedAt: published ? new Date() : null,
      media: { create: media.map((item: { type?: string; url?: string; caption?: string; paragraphIndex?: number }, index: number) => ({ type: item.type === "VIDEO" ? "VIDEO" : "IMAGE", url: typeof item.url === "string" ? item.url.trim().slice(0, 500) : "", caption: typeof item.caption === "string" ? item.caption.trim().slice(0, 300) || null : null, paragraphIndex: Math.max(0, Math.floor(Number(item.paragraphIndex) || 0)), sortOrder: index })).filter((item: { url: string }) => item.url) }
    }
  });

  await createArticleVersion(article, (session?.user as { id?: string } | undefined)?.id || null, "Created");
  await writeAuditLog({
    actor: { id: (session?.user as { id?: string } | undefined)?.id, email: session?.user?.email },
    action: "ARTICLE_CREATE",
    resource: "article",
    resourceId: article.id,
    details: { slug: article.slug, published: article.published },
    request: req
  });
  return NextResponse.json(article, { status: 201 });
}
