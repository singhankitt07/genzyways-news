import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions, hasStaffRole } from "@/lib/auth";
import { writeAuditLog } from "@/lib/audit";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!hasStaffRole(session, ["ADMIN", "EDITOR"])) {
    return NextResponse.json({ error: "Editor access required" }, { status: 403 });
  }
  const versions = await prisma.articleVersion.findMany({
    where: { articleId: id },
    orderBy: { version: "desc" },
    select: { id: true, version: true, note: true, createdBy: true, createdAt: true }
  });
  return NextResponse.json({ versions });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const session = await getServerSession(authOptions);
  if (!hasStaffRole(session, ["ADMIN", "EDITOR"])) {
    return NextResponse.json({ error: "Editor access required" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const versionId = typeof body?.versionId === "string" ? body.versionId : "";
  if (!versionId) {
    return NextResponse.json({ error: "Version is required." }, { status: 400 });
  }

  const version = await prisma.articleVersion.findFirst({
    where: { id: versionId, articleId: id }
  });
  if (!version) {
    return NextResponse.json({ error: "Version not found." }, { status: 404 });
  }

  const snapshot = version.snapshot as Record<string, unknown>;
  const article = await prisma.article.update({
    where: { id },
    data: {
      title: typeof snapshot.title === "string" ? snapshot.title : undefined,
      titleHi: typeof snapshot.titleHi === "string" ? snapshot.titleHi : null,
      summary: typeof snapshot.summary === "string" ? snapshot.summary : undefined,
      summaryHi: typeof snapshot.summaryHi === "string" ? snapshot.summaryHi : null,
      content: typeof snapshot.content === "string" ? snapshot.content : undefined,
      contentHi: typeof snapshot.contentHi === "string" ? snapshot.contentHi : null,
      contentFormat: typeof snapshot.contentFormat === "string" ? snapshot.contentFormat : undefined,
      contentHiFormat: typeof snapshot.contentHiFormat === "string" ? snapshot.contentHiFormat : undefined,
      imageUrl: typeof snapshot.imageUrl === "string" ? snapshot.imageUrl : null,
      sourceName: typeof snapshot.sourceName === "string" ? snapshot.sourceName : null,
      sourceUrl: typeof snapshot.sourceUrl === "string" ? snapshot.sourceUrl : null,
      category: typeof snapshot.category === "string" ? snapshot.category : undefined,
      author: typeof snapshot.author === "string" ? snapshot.author : undefined,
      breaking: snapshot.breaking === true,
      live: snapshot.live === true,
      subscriberOnly: snapshot.subscriberOnly === true,
      published: snapshot.published === true,
      publishedHi: snapshot.publishedHi === true,
      workflowStatus: typeof snapshot.workflowStatus === "string" ? snapshot.workflowStatus : "DRAFT",
      scheduledAt: typeof snapshot.scheduledAt === "string" ? new Date(snapshot.scheduledAt) : null
    }
  });

  await writeAuditLog({
    actor: {
      id: (session?.user as { id?: string } | undefined)?.id,
      email: session?.user?.email
    },
    action: "ARTICLE_RESTORE",
    resource: "article",
    resourceId: id,
    details: { version: version.version },
    request
  });
  return NextResponse.json(article);
}
