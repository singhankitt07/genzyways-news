import type { NextRequest } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

type AuditActor = {
  id?: string | null;
  email?: string | null;
};

type AuditInput = {
  actor: AuditActor;
  action: string;
  resource: string;
  resourceId?: string | null;
  details?: Record<string, unknown>;
  request?: Request | NextRequest;
};

export async function writeAuditLog({
  actor,
  action,
  resource,
  resourceId,
  details,
  request
}: AuditInput) {
  const forwardedFor = request?.headers.get("x-forwarded-for");
  const ip = forwardedFor?.split(",")[0]?.trim() || request?.headers.get("x-real-ip") || null;
  const userAgent = request?.headers.get("user-agent") || null;

  await prisma.auditLog.create({
    data: {
      actorId: actor.id || null,
      actorEmail: actor.email || null,
      action,
      resource,
      resourceId: resourceId || null,
      details: details as Prisma.InputJsonValue | undefined,
      ip,
      userAgent
    }
  });
}
