import { prisma } from "@/lib/prisma";
import ArticleCard from "@/components/ArticleCard";
import EmptyState from "@/components/EmptyState";
import { categoryFromSlug } from "@/lib/i18n-data";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

export const revalidate = 60;
const PAGE_SIZE = 24;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const category = categoryFromSlug(slug);
  if (!category) return {};
  const title = `${category.label.en} News | GenzyWays News`;
  const description = `Latest ${category.label.en} stories, updated daily on GenzyWays News.`;
  return {
    title,
    description,
    alternates: { canonical: `/category/${category.slug}` },
    openGraph: {
      title,
      description,
      type: "website",
      url: `/category/${category.slug}`,
      siteName: "GenzyWays News",
      images: [{ url: "/brand/png/genzywaynews-og-image.png", width: 1200, height: 630, alt: "GenzyWays News logo" }]
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/brand/png/genzywaynews-og-image.png"]
    }
  };
}

export default async function CategoryPage({
  params,
  searchParams
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { slug } = await params;
  const { page: requestedPage } = await searchParams;
  const category = categoryFromSlug(slug);
  if (!category) notFound();

  const page = Math.max(1, Number.parseInt(requestedPage || "1", 10) || 1);
  const [articles, total] = await Promise.all([
    prisma.article.findMany({
      where: { published: true, category: category.label.en },
      orderBy: { createdAt: "desc" },
      take: PAGE_SIZE,
      skip: (page - 1) * PAGE_SIZE
    }),
    prisma.article.count({ where: { published: true, category: category.label.en } })
  ]);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="py-8">
      <h1 className="font-serif text-4xl mb-8 pb-4 border-b-2 border-press inline-block">{category.label.en}</h1>
      {articles.length === 0 ? (
        <EmptyState variant="section" />
      ) : (
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10">
            {articles.map((a) => (
              <ArticleCard key={a.id} {...a} />
            ))}
          </div>
          {totalPages > 1 && (
            <nav className="mt-10 flex items-center justify-center gap-4" aria-label="Category pagination">
              {page > 1 && <a href={`/category/${category.slug}?page=${page - 1}`} rel="prev" className="button-secondary">Previous</a>}
              <span className="text-sm text-ink/60">Page {page} of {totalPages}</span>
              {page < totalPages && <a href={`/category/${category.slug}?page=${page + 1}`} rel="next" className="button-secondary">Next</a>}
            </nav>
          )}
        </>
      )}
    </div>
  );
}
