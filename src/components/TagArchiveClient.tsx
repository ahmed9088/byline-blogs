"use client";

import React from 'react';
import Link from 'next/link';
import { Clock } from 'lucide-react';
import SEOHead from './SEOHead';
import { SITE_URL } from '../lib/site';
import type { ContentPost } from '../lib/content-types';
import { formatReadingTime } from '../lib/reading-time';

export default function TagArchiveClient({
  slug,
  initialTagName,
  initialPosts,
}: {
  slug: string;
  initialTagName: string;
  initialPosts: ContentPost[];
}) {
  const posts = initialPosts;
  const tagName = initialTagName;

  const tagUrl = `${SITE_URL}/tag/${slug}`;

  return (
    <div className="space-y-8 py-5">
      <SEOHead 
        title={`#${tagName} Articles`}
        description={`Browse technical essays and articles tagged with #${tagName}.`}
        url={tagUrl}
      />

      {/* Header */}
      <div className="max-w-3xl border-b border-zinc-300 pb-6 dark:border-zinc-700">
        <span className="text-[10px] uppercase font-semibold text-editorial-accent dark:text-editorial-gold tracking-[0.18em]">
          Topic archive
        </span>
        <h1 className="text-4xl sm:text-5xl font-semibold font-serif mt-2 text-neutral-900 dark:text-neutral-50 tracking-tight">
          #{tagName}
        </h1>
      </div>

      {/* Grid List */}
      {posts.length === 0 ? (
        <div className="py-20 text-center text-xs text-neutral-500 font-serif italic">
          No articles published with this tag yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-10">
          {posts.map((post) => (
            <article key={post._id} className="flex flex-col group border-t border-zinc-300 pt-4 dark:border-zinc-700">
              {post.featuredImage && (
                <div className="overflow-hidden rounded-md mb-4 aspect-[16/10] bg-neutral-100 dark:bg-neutral-900">
                  <Link href={`/post/${post.slug}`}>
                    <img
                      src={post.featuredImage}
                      alt={post.title || "Tagged article cover image"}
                      className="w-full h-full object-cover group-hover:scale-[1.01] transition-transform duration-300"
                    />
                  </Link>
                </div>
              )}
              <div className="flex-grow space-y-2">
                <span className="text-[9px] uppercase tracking-wider text-editorial-accent dark:text-editorial-gold font-bold">
                  {post.category?.name}
                </span>
                <Link href={`/post/${post.slug}`} className="block">
                  <h3 className="text-lg font-semibold leading-snug group-hover:text-editorial-accent dark:group-hover:text-editorial-gold transition-colors font-serif text-neutral-900 dark:text-neutral-100 line-clamp-2">
                    {post.title}
                  </h3>
                </Link>
                <p className="text-xs text-neutral-550 dark:text-neutral-400 leading-relaxed font-sans line-clamp-3">
                  {post.summary}
                </p>
              </div>
              <div className="flex items-center space-x-3 text-[10px] text-neutral-455 dark:text-neutral-500 font-sans pt-4 mt-4 border-t border-neutral-100 dark:border-neutral-900">
                <span>By {post.author?.name || 'Byline Desk'}</span>
                <span>•</span>
                <span className="flex items-center"><Clock className="w-3.5 h-3.5 mr-1 text-editorial-accent" /> {formatReadingTime(post.readingTime)}</span>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
