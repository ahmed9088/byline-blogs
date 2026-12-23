import type { Metadata } from 'next';
import Link from 'next/link';
import { Clock, ArrowUpRight } from 'lucide-react';
import NewsletterInline from '../../components/NewsletterInline';
import type { ContentApiResponse, ContentPost } from '../../lib/content-types';
import { formatReadingTime } from '../../lib/reading-time';
import { getPublicApiUrl, SITE_URL } from '../../lib/site';

export const revalidate = 300;

export const metadata: Metadata = {
  title: 'Latest Stories',
  description: 'The latest reporting and essays published by Bylines Journal.',
  alternates: { canonical: `${SITE_URL}/daily-news` },
};

async function getLatestStories(): Promise<{ posts: ContentPost[]; unavailable: boolean }> {
  try {
    const response = await fetch(getPublicApiUrl('/posts?limit=12'), {
      next: { revalidate },
    });

    if (!response.ok) {
      throw new Error(`Posts API returned ${response.status}`);
    }

    const result = await response.json() as ContentApiResponse<ContentPost>;
    return {
      posts: result.success && Array.isArray(result.posts) ? result.posts : [],
      unavailable: !result.success,
    };
  } catch (error) {
    console.error('Failed to load latest stories:', error);
    return { posts: [], unavailable: true };
  }
}

function formatPublishedDate(value?: string): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

export default async function DailyNewsPage() {
  const { posts, unavailable } = await getLatestStories();

  return (
    <div className="space-y-12 pb-16">
      <section className="border-b border-zinc-300 dark:border-zinc-700 pb-9 pt-3">
        <p className="text-[10px] font-mono font-semibold uppercase tracking-[0.18em] text-editorial-accent dark:text-editorial-gold">
          The Bylines dispatch
        </p>
        <div className="mt-3 grid gap-5 md:grid-cols-[minmax(0,1fr)_260px] md:items-end">
          <div>
            <h1 className="max-w-3xl text-4xl sm:text-5xl lg:text-6xl font-serif font-semibold leading-[1.05] tracking-tight text-neutral-900 dark:text-neutral-50">
              Latest stories
            </h1>
            <p className="mt-4 max-w-2xl text-base sm:text-lg leading-relaxed text-neutral-600 dark:text-neutral-300">
                New writing and reporting from the Bylines editorial desk, gathered in one place.
            </p>
          </div>
          <Link
            href="/posts"
            className="inline-flex w-fit items-center gap-2 border-b border-editorial-accent pb-1 text-sm font-semibold text-editorial-accent hover:border-neutral-900 hover:text-neutral-900 dark:text-editorial-gold dark:hover:border-white dark:hover:text-white"
          >
            Browse the archive <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <section aria-labelledby="latest-heading">
        <div className="mb-5 flex items-baseline justify-between border-b border-zinc-300 pb-3 dark:border-zinc-700">
          <h2 id="latest-heading" className="text-xl font-serif font-semibold text-neutral-900 dark:text-neutral-100">
            Recently published
          </h2>
          {posts.length > 0 && (
            <span className="text-xs text-neutral-500 dark:text-neutral-400">
              {posts.length} {posts.length === 1 ? 'story' : 'stories'}
            </span>
          )}
        </div>

        {posts.length > 0 ? (
          <div className="divide-y divide-zinc-300 dark:divide-zinc-700">
            {posts.map((post) => {
              const publishedDate = formatPublishedDate(post.publishedAt);

              return (
                <article key={post._id} className="grid gap-3 py-6 sm:grid-cols-[minmax(0,1fr)_150px] sm:gap-8">
                  <div className="space-y-2">
                    {post.category?.slug ? (
                      <Link
                        href={`/category/${post.category.slug}`}
                        className="text-[10px] font-mono font-semibold uppercase tracking-wider text-editorial-accent hover:underline dark:text-editorial-gold"
                      >
                        {post.category.name}
                      </Link>
                    ) : (
                      <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-editorial-accent dark:text-editorial-gold">
                        Journal
                      </span>
                    )}
                    <h3 className="max-w-3xl text-xl sm:text-2xl font-serif font-semibold leading-snug text-neutral-900 dark:text-neutral-100">
                      <Link href={`/post/${post.slug}`} className="hover:text-editorial-accent dark:hover:text-editorial-gold">
                        {post.title}
                      </Link>
                    </h3>
                    {post.summary && (
                      <p className="max-w-3xl text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
                        {post.summary}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-3 text-xs text-neutral-500 dark:text-neutral-400 sm:flex-col sm:items-end sm:justify-center sm:gap-1">
                    <span>{post.author?.name ? `By ${post.author.name}` : 'Bylines Editorial'}</span>
                    {publishedDate && <time dateTime={post.publishedAt}>{publishedDate}</time>}
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {formatReadingTime(post.readingTime)}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="border-y border-zinc-300 py-10 text-center dark:border-zinc-700">
            <p className="font-serif text-lg text-neutral-800 dark:text-neutral-200">
              {unavailable ? 'Stories are temporarily unavailable.' : 'No stories have been published yet.'}
            </p>
            <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">
              {unavailable ? 'Please try again shortly.' : 'Visit the archive to explore earlier writing.'}
            </p>
          </div>
        )}
      </section>

      <NewsletterInline />
    </div>
  );
}
