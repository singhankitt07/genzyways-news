export const ARTICLE_WORKFLOW_STATUSES = [
  "DRAFT",
  "IN_REVIEW",
  "APPROVED",
  "SCHEDULED",
  "PUBLISHED",
  "ARCHIVED"
] as const;

export type ArticleWorkflowStatus = typeof ARTICLE_WORKFLOW_STATUSES[number];

export function isArticleWorkflowStatus(value: unknown): value is ArticleWorkflowStatus {
  return typeof value === "string" && ARTICLE_WORKFLOW_STATUSES.includes(value as ArticleWorkflowStatus);
}

export function workflowStatusForPublish(publish: boolean, scheduledAt?: Date | null): ArticleWorkflowStatus {
  if (publish) return "PUBLISHED";
  if (scheduledAt) return "SCHEDULED";
  return "DRAFT";
}
