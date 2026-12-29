"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import ArticleRichTextEditor from "@/components/ArticleRichTextEditor";
import { parseRichText, richTextToPlainText, type ContentFormat } from "@/lib/article-content";
import type { ArticleWorkflowStatus } from "@/lib/article-workflow";

const CATEGORIES = ["Current Affairs", "Tech News", "AI World", "Business", "Opinion", "Cricket", "India News", "Entertainment", "World News", "Lifestyle"];

type Initial = {
  id?: string;
  title?: string;
  titleHi?: string | null;
  summary?: string;
  summaryHi?: string | null;
  content?: string;
  contentHi?: string | null;
  contentFormat?: string;
  contentHiFormat?: string;
  category?: string;
  imageUrl?: string | null;
  sourceName?: string | null;
  sourceUrl?: string | null;
  author?: string;
  breaking?: boolean;
  live?: boolean;
  subscriberOnly?: boolean;
  published?: boolean;
  publishedHi?: boolean;
  workflowStatus?: string;
  scheduledAt?: string | Date | null;
  media?: { id?: string; type: "IMAGE" | "VIDEO"; url: string; caption?: string | null; paragraphIndex: number }[];
};

type MediaDraft = { type: "IMAGE" | "VIDEO"; url: string; caption: string; paragraphIndex: number };
type ArticleVersion = { id: string; version: number; note: string | null; createdAt: string };

export default function ArticleForm({ initial }: { initial?: Initial }) {
  const router = useRouter();
  const isEdit = !!initial?.id;
  const [form, setForm] = useState({
    title: initial?.title || "",
    titleHi: initial?.titleHi || "",
    summary: initial?.summary || "",
    summaryHi: initial?.summaryHi || "",
    content: initial?.content || "",
    contentHi: initial?.contentHi || "",
    contentFormat: initial?.contentFormat || "MARKDOWN",
    contentHiFormat: initial?.contentHiFormat || "MARKDOWN",
    category: initial?.category || CATEGORIES[0],
    imageUrl: initial?.imageUrl || "",
    sourceName: initial?.sourceName || "",
    sourceUrl: initial?.sourceUrl || "",
    author: initial?.author || "Staff Reporter",
    breaking: initial?.breaking || false,
    live: initial?.live || false,
    subscriberOnly: initial?.subscriberOnly || false,
    published: initial?.published || false,
    publishedHi: initial?.publishedHi || false,
    workflowStatus: initial?.workflowStatus || "DRAFT",
    scheduledAt: initial?.scheduledAt ? new Date(initial.scheduledAt).toISOString().slice(0, 16) : ""
  });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [enhancing, setEnhancing] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState("");
  const [versions, setVersions] = useState<ArticleVersion[]>([]);
  const [restoring, setRestoring] = useState(false);
  const [media, setMedia] = useState<MediaDraft[]>(initial?.media?.map((item) => ({ type: item.type, url: item.url, caption: item.caption || "", paragraphIndex: item.paragraphIndex })) || []);

  useEffect(() => {
    if (!initial?.id) return;
    fetch(`/api/articles/${initial.id}/versions`)
      .then((response) => response.json())
      .then((data) => setVersions(Array.isArray(data.versions) ? data.versions : []))
      .catch(() => setVersions([]));
  }, [initial?.id]);

  async function restoreVersion(versionId: string) {
    if (!initial?.id || !window.confirm("Restore this article version? Unsaved changes will be lost.")) return;
    setRestoring(true);
    setError("");
    const response = await fetch(`/api/articles/${initial.id}/versions`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ versionId })
    });
    setRestoring(false);
    if (!response.ok) {
      setError("Could not restore that version.");
      return;
    }
    router.refresh();
  }
  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    const body = new FormData();
    body.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body });
    const data = await res.json();
    setUploading(false);
    if (!res.ok) {
      setError(data.error || "Upload failed.");
      return;
    }
    setForm({ ...form, imageUrl: data.url });
    setUploadedFileName(file.name);
  }

  async function uploadArticleMedia(index: number, e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError("");
    const body = new FormData();
    body.append("file", file);
    body.append("kind", media[index]?.type === "VIDEO" ? "video" : "image");
    const res = await fetch("/api/upload", { method: "POST", body });
    const data = await res.json();
    setUploading(false);
    if (!res.ok) {
      setError(data.error || "Media upload failed.");
      return;
    }
    setMedia((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, url: data.url } : item));
  }

  async function handleSubmit(e: React.FormEvent, statusOverride?: ArticleWorkflowStatus) {
    e.preventDefault();
    const articleHasText = form.contentFormat === "RICH_TEXT" ? richTextToPlainText(parseRichText(form.content) || { type: "doc", content: [] }).trim().length > 0 : Boolean(form.content.trim());
    const hindiHasText = form.contentHiFormat === "RICH_TEXT" ? richTextToPlainText(parseRichText(form.contentHi) || { type: "doc", content: [] }).trim().length > 0 : Boolean(form.contentHi.trim());
    if (!articleHasText || (form.publishedHi && (!form.titleHi.trim() || !form.summaryHi.trim() || !hindiHasText))) {
      setError("Add the required article text before saving.");
      return;
    }
    setSaving(true);
    setError("");
    const workflowStatus = statusOverride || form.workflowStatus;
    const published = workflowStatus === "PUBLISHED";
    const payload = {
      ...form,
      media,
      workflowStatus,
      published,
      scheduledAt: workflowStatus === "SCHEDULED" ? form.scheduledAt : null
    };
    const res = await fetch(isEdit ? `/api/articles/${initial!.id}` : "/api/articles", {
      method: isEdit ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    setSaving(false);
    if (!res.ok) {
      setError("Something went wrong saving this article.");
      return;
    }
    router.push("/admin");
    router.refresh();
  }

  async function enhanceWithAi() {
    if (!initial?.id) return;
    setEnhancing(true);
    setError("");
    const response = await fetch(`/api/admin/articles/${initial.id}/ai`, { method: "POST" });
    const data = await response.json();
    setEnhancing(false);
    if (!response.ok) {
      setError(data.error || "AI enhancement failed.");
      return;
    }
    setForm((current) => ({ ...current, title: data.title || current.title, titleHi: data.titleHi || current.titleHi, summary: data.summary || current.summary, summaryHi: data.summaryHi || current.summaryHi, content: data.content || current.content, contentHi: data.contentHi || current.contentHi, contentFormat: data.contentFormat || current.contentFormat, contentHiFormat: data.contentHiFormat || current.contentHiFormat, category: data.category || current.category, published: false, publishedHi: false }));
  }

  return (
    <form onSubmit={(e) => handleSubmit(e)} className="admin-editor-form space-y-5">
      <div>
        <div className="mb-1 flex flex-wrap items-center justify-between gap-2"><label className="block text-sm">Headline</label>{isEdit && <button type="button" onClick={enhanceWithAi} disabled={enhancing} className="button-secondary text-xs disabled:opacity-60">{enhancing ? "Enhancing..." : "Enhance with AI"}</button>}</div>
        <input
          required
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          className="w-full border border-line bg-surface px-3 py-2 text-lg font-serif"
        />
      </div>
      <section className="border-t border-line pt-5">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3"><div><p className="section-kicker mb-1">Story media</p><h2 className="font-serif text-2xl">Photos and video</h2><p className="text-sm text-ink/60">Add media after a paragraph. Paragraph 1 means after the first paragraph.</p></div><button type="button" onClick={() => setMedia((current) => [...current, { type: "IMAGE", url: "", caption: "", paragraphIndex: 1 }])} className="button-secondary text-sm">+ Add media</button></div>
        <div className="space-y-3">
          {media.map((item, index) => <div key={`${item.url}-${index}`} className="border border-line bg-surface p-4">
            <div className="grid gap-3 sm:grid-cols-[140px_1fr_120px_auto]">
              <select value={item.type} onChange={(event) => setMedia((current) => current.map((entry, itemIndex) => itemIndex === index ? { ...entry, type: event.target.value as MediaDraft["type"] } : entry))} className="border border-line bg-paper px-3 py-2"><option value="IMAGE">Photo</option><option value="VIDEO">Video</option></select>
              <input value={item.url} onChange={(event) => setMedia((current) => current.map((entry, itemIndex) => itemIndex === index ? { ...entry, url: event.target.value } : entry))} placeholder="Paste media URL or upload a file" className="min-w-0 border border-line bg-paper px-3 py-2" />
              <label className="cursor-pointer border border-line px-3 py-2 text-center text-sm hover:bg-ink/5">Upload<input type="file" accept={item.type === "VIDEO" ? "video/mp4,video/webm,video/quicktime" : "image/*"} onChange={(event) => uploadArticleMedia(index, event)} disabled={uploading} className="hidden" /></label>
              <button type="button" onClick={() => setMedia((current) => current.filter((_, itemIndex) => itemIndex !== index))} className="text-sm text-press underline">Remove</button>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_180px]"><input value={item.caption} onChange={(event) => setMedia((current) => current.map((entry, itemIndex) => itemIndex === index ? { ...entry, caption: event.target.value } : entry))} placeholder="Caption (optional)" className="border border-line bg-paper px-3 py-2" /><label className="text-sm">After paragraph<input type="number" min="1" value={item.paragraphIndex} onChange={(event) => setMedia((current) => current.map((entry, itemIndex) => itemIndex === index ? { ...entry, paragraphIndex: Math.max(1, Number(event.target.value) || 1) } : entry))} className="mt-1 w-full border border-line bg-paper px-3 py-2" /></label></div>
            {item.url && <p className="mt-2 truncate text-xs text-ink/55">{item.url}</p>}
          </div>)}
          {!media.length && <p className="border border-dashed border-line p-5 text-sm text-ink/60">No inline media added yet.</p>}
        </div>
      </section>
      {form.publishedHi && <div className="border-t border-line pt-5"><p className="section-kicker mb-3">Hindi newsroom version</p><label className="block text-sm mb-3">Hindi headline<input required value={form.titleHi} onChange={(e) => setForm({ ...form, titleHi: e.target.value })} placeholder="हिंदी हेडलाइन" className="mt-1 w-full border border-line bg-surface px-3 py-2 text-lg font-serif" /></label><label className="block text-sm mb-3">Hindi summary<textarea required rows={2} value={form.summaryHi} onChange={(e) => setForm({ ...form, summaryHi: e.target.value })} placeholder="हिंदी सारांश" className="mt-1 w-full border border-line bg-surface px-3 py-2" /></label><div className="block text-sm">Hindi article body<ArticleRichTextEditor value={form.contentHi} format={form.contentHiFormat} onChange={(content, format: ContentFormat) => setForm({ ...form, contentHi: content, contentHiFormat: format })} label="Hindi article body" /></div></div>}
      <div>
        <label className="block text-sm mb-1">Summary (shown on homepage / listings)</label>
        <textarea
          required
          rows={2}
          value={form.summary}
          onChange={(e) => setForm({ ...form, summary: e.target.value })}
          className="w-full border border-line bg-surface px-3 py-2"
        />
      </div>
      <div>
        <label className="mb-1 block text-sm">Article body</label>
        <ArticleRichTextEditor value={form.content} format={form.contentFormat} onChange={(content, format) => setForm({ ...form, content, contentFormat: format })} label="Article body" />
      </div>
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm mb-1">Category</label>
          <select
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="w-full border border-line bg-surface px-3 py-2"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm mb-1">Byline</label>
          <input
            value={form.author}
            onChange={(e) => setForm({ ...form, author: e.target.value })}
            className="w-full border border-line bg-surface px-3 py-2"
          />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm">Source name<input value={form.sourceName} onChange={(e) => setForm({ ...form, sourceName: e.target.value })} placeholder="Official source or publication" className="mt-1 w-full border border-line bg-surface px-3 py-2" /></label><label className="block text-sm">Source URL<input type="url" value={form.sourceUrl} onChange={(e) => setForm({ ...form, sourceUrl: e.target.value })} placeholder="https://source.example/article" className="mt-1 w-full border border-line bg-surface px-3 py-2" /></label></div>
      <div>
        <label className="block text-sm mb-1">Cover image</label>
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
          <input
            value={form.imageUrl}
            onChange={(e) => {
              setForm({ ...form, imageUrl: e.target.value });
              setUploadedFileName("");
            }}
            placeholder="Paste an image URL, or upload a file"
            className="w-full min-w-0 flex-1 border border-line bg-surface px-3 py-2"
          />
          <label className="w-full sm:w-auto border border-line px-3 py-2 text-sm text-center cursor-pointer hover:bg-ink/5 whitespace-nowrap">
            {uploading ? "Uploading..." : "Upload file"}
            <input type="file" accept="image/*" onChange={handleFileUpload} disabled={uploading} className="hidden" />
          </label>
        </div>
        {uploadedFileName && <p className="mt-1 text-xs text-ink/60">Uploaded: {uploadedFileName}</p>}
        {form.imageUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={form.imageUrl} alt="" className="mt-2 h-32 object-cover border border-line" />
        )}
      </div>
      <div className="flex flex-wrap gap-4 sm:gap-6">
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={form.breaking}
            onChange={(e) => setForm({ ...form, breaking: e.target.checked })}
          />
          Mark as Breaking News
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.live} onChange={(e) => setForm({ ...form, live: e.target.checked })} />
          Mark as Live coverage
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" checked={form.subscriberOnly} onChange={(e) => setForm({ ...form, subscriberOnly: e.target.checked })} />
          Subscribers only
        </label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.publishedHi} onChange={(event) => setForm({ ...form, publishedHi: event.target.checked })} />Publish to Hindi Newsroom</label>
      </div>
      {error && <p className="text-press text-sm">{error}</p>}
      <div className="grid gap-4 border-t border-line pt-5 sm:grid-cols-2">
        <label className="block text-sm">
          Editorial status
          <select
            value={form.workflowStatus}
            onChange={(event) => setForm({ ...form, workflowStatus: event.target.value })}
            className="mt-1 w-full border border-line bg-surface px-3 py-2"
          >
            <option value="DRAFT">Draft</option>
            <option value="IN_REVIEW">In review</option>
            <option value="APPROVED">Approved</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="PUBLISHED">Published</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </label>
        {form.workflowStatus === "SCHEDULED" && (
          <label className="block text-sm">
            Publish at
            <input
              type="datetime-local"
              required
              value={form.scheduledAt}
              onChange={(event) => setForm({ ...form, scheduledAt: event.target.value })}
              className="mt-1 w-full border border-line bg-surface px-3 py-2"
            />
          </label>
        )}
      </div>
      {isEdit && versions.length > 0 && (
        <section className="border-t border-line pt-5">
          <p className="section-kicker mb-2">Version history</p>
          <div className="space-y-2">
            {versions.map((version) => (
              <div key={version.id} className="flex items-center justify-between gap-3 border border-line bg-surface px-3 py-2 text-sm">
                <span>Version {version.version} · {new Date(version.createdAt).toLocaleString()} {version.note ? `· ${version.note}` : ""}</span>
                <button type="button" disabled={restoring} onClick={() => restoreVersion(version.id)} className="text-press underline disabled:opacity-50">Restore</button>
              </div>
            ))}
          </div>
        </section>
      )}
      <div className="flex flex-col gap-3 pt-2 sm:flex-row">
        <button
          type="button"
          disabled={saving}
          onClick={(e) => handleSubmit(e as any, "DRAFT")}
          className="button-secondary w-full sm:w-auto"
        >
          Save as Draft
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={(e) => handleSubmit(e as any, "IN_REVIEW")}
          className="button-secondary w-full sm:w-auto"
        >
          Submit for Review
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={(e) => handleSubmit(e as any, "PUBLISHED")}
          className="button-primary"
        >
          {saving ? "Saving..." : "Publish"}
        </button>
      </div>
    </form>
  );
}
