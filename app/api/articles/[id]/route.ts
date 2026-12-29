import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, hasStaffRole } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { createArticleVersion } from "@/lib/article-version";
import { isArticleWorkflowStatus } from "@/lib/article-workflow";
import { prisma } from "@/lib/prisma";
import { normalizeArticleContent } from "@/lib/article-content";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!hasStaffRole(session, ["ADMIN", "EDITOR"])) return NextResponse.json({ error: "Editor access required" }, { status: 403 });

  const article = await prisma.article.findUnique({ where: { id }, include: { media: { orderBy: [{ paragraphIndex: "asc" }, { sortOrder: "asc" }] } } });
  if (!article) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(article);
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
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
  if (!articleContent || (contentHi && !hindiContent) || (publishedHi && (!titleHi?.trim() || !summaryHi?.trim() || !hindiContent))) return NextResponse.json({ error: "Article content is invalid." }, { status: 400 });
  const media = Array.isArray(body.media) ? body.media : [];

  const article = await prisma.$transaction(async (transaction) => {
    await transaction.articleMedia.deleteMany({ where: { articleId: id } });
    return transaction.article.update({
      where: { id },
      data: { title, titleHi: typeof titleHi === "string" ? titleHi.trim().slice(0, 240) || null : null, summary, summaryHi: typeof summaryHi === "string" ? summaryHi.trim().slice(0, 1000) || null : null, content: articleContent.content, contentFormat: articleContent.format, contentHi: hindiContent?.content || null, contentHiFormat: hindiContent?.format || "MARKDOWN", category, imageUrl: imageUrl || null, sourceName: typeof sourceName === "string" ? sourceName.trim().slice(0, 120) || null : null, sourceUrl: typeof sourceUrl === "string" && /^https?:\/\//i.test(sourceUrl.trim()) ? sourceUrl.trim().slice(0, 500) : null, author, breaking: !!breaking, live: !!live, subscriberOnly: !!subscriberOnly, published: !!published, publishedHi: !!publishedHi, workflowStatus, scheduledAt: scheduledAt && !Number.isNaN(scheduledAt.getTime()) ? scheduledAt : null, submittedAt: workflowStatus === "IN_REVIEW" || workflowStatus === "APPROVED" || workflowStatus === "PUBLISHED" ? new Date() : undefined, approvedAt: workflowStatus === "APPROVED" || workflowStatus === "PUBLISHED" ? new Date() : undefined, approvedBy: workflowStatus === "APPROVED" || workflowStatus === "PUBLISHED" ? (session?.user as { id?: string } | undefined)?.id || null : undefined, publishedAt: published ? new Date() : undefined, media: { create: media.map((item: { type?: string; url?: string; caption?: string; paragraphIndex?: number }, index: number) => ({ type: item.type === "VIDEO" ? "VIDEO" : "IMAGE", url: typeof item.url === "string" ? item.url.trim().slice(0, 500) : "", caption: typeof item.caption === "string" ? item.caption.trim().slice(0, 300) || null : null, paragraphIndex: Math.max(0, Math.floor(Number(item.paragraphIndex) || 0)), sortOrder: index })).filter((item: { url: string }) => item.url) } }
    });
  });

  await createArticleVersion(article, (session?.user as { id?: string } | undefined)?.id || null);
  await writeAuditLog({
    actor: { id: (session?.user as { id?: string } | undefined)?.id, email: session?.user?.email },
    action: "ARTICLE_UPDATE",
    resource: "article",
    resourceId: article.id,
    details: { slug: article.slug, published: article.published },
    request: req
  });
  return NextResponse.json(article);
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!hasStaffRole(session, ["ADMIN", "EDITOR"])) return NextResponse.json({ error: "Editor access required" }, { status: 403 });

  const existing = await prisma.article.findUnique({ where: { id }, select: { id: true, slug: true } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });
  await prisma.article.delete({ where: { id } });
  await writeAuditLog({
    actor: { id: (session?.user as { id?: string } | undefined)?.id, email: session?.user?.email },
    action: "ARTICLE_DELETE",
    resource: "article",
    resourceId: existing.id,
    details: { slug: existing.slug },
    request: _req
  });
  return NextResponse.json({ ok: true });
}
