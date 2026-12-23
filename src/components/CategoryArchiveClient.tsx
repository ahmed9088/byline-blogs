"use client";

import React from 'react';
import Link from 'next/link';
import { Clock, ArrowLeft } from 'lucide-react';
import SEOHead from './SEOHead';
import { CollectionPageJSONLD, BreadcrumbJSONLD } from './JSONLD';
import BookmarkButton from './BookmarkButton';
import { motion } from 'framer-motion';
import { SITE_URL } from '../lib/site';
import type { ContentCategory, ContentPost } from '../lib/content-types';
import { formatReadingTime } from '../lib/reading-time';

export default function CategoryArchiveClient({
  slug,
  initialCategory,
  initialPosts,
}: {
  slug: string;
  initialCategory: ContentCategory;
  initialPosts: ContentPost[];
}) {
  const posts = initialPosts;
  const currentCategory = initialCategory;

  const catUrl = `${SITE_URL}/category/${slug}`;

  return (
    <div className="py-5 space-y-10">
      <SEOHead 
        title={currentCategory?.name ? `${currentCategory.name} Section Archive` : 'Category Stream'} 
        description={currentCategory?.description || `Explore published articles and research papers in ${currentCategory?.name || 'this category'}.`}
        url={catUrl}
        type="website"
      />
      <CollectionPageJSONLD
        name={currentCategory?.name || 'Publication Section'}
        description={currentCategory?.description || 'Browse curated articles and reports.'}
        url={catUrl}
      />
      <BreadcrumbJSONLD
        items={[
          { name: "Home", url: SITE_URL },
          { name: "Categories", url: `${SITE_URL}/category` },
          { name: currentCategory?.name || "Category", url: catUrl },
        ]}
      />

      {/* Back Navigation */}
      <div>
        <Link 
          href="/category" 
          className="inline-flex items-center gap-2 text-xs font-semibold text-neutral-500 hover:text-editorial-accent dark:hover:text-editorial-gold transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>All Editorial Sections</span>
        </Link>
      </div>

      {/* Category Hero Header */}
      {currentCategory && (
        <div className="border-y border-zinc-300 py-8 sm:py-10 dark:border-zinc-700 space-y-4">
          <span className="text-[10px] font-mono uppercase tracking-[0.18em] text-editorial-accent dark:text-editorial-gold">
            Journal section
          </span>
          <h1 className="text-4xl sm:text-5xl font-semibold font-serif text-neutral-900 dark:text-neutral-50 tracking-tight">
            {currentCategory.name}
          </h1>

          {currentCategory.description && (
            <p className="text-base sm:text-lg text-neutral-600 dark:text-neutral-400 max-w-3xl font-serif leading-relaxed">
              {currentCategory.description}
            </p>
          )}
        </div>
      )}

      {/* Article Cards Grid */}
      {posts.length === 0 ? (
        <div className="py-16 text-center text-sm text-neutral-500 font-serif border-y border-zinc-300 dark:border-zinc-700">
        No stories have been published in this section yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-10">
          {posts.map((post) => (
            <motion.article 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              key={post._id} 
              className="flex flex-col justify-between group border-t border-zinc-300 dark:border-zinc-700 pt-4"
            >
              <div className="space-y-3">
                {post.featuredImage && (
                  <div className="overflow-hidden rounded-md aspect-[16/10] bg-neutral-100 dark:bg-neutral-900">
                    <Link href={`/post/${post.slug}`}>
                      <img
                        src={post.featuredImage}
                        alt={post.title || "Category article cover"}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                      />
                    </Link>
                  </div>
                )}

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[9px] uppercase tracking-widest font-extrabold text-editorial-accent dark:text-editorial-gold">
                      {post.category?.name || currentCategory?.name}
                    </span>
                    {post.isPremium && (
                      <span className="px-2 py-0.5 bg-amber-500 text-white text-[8px] font-bold rounded uppercase">
                        Premium
                      </span>
                    )}
                  </div>

                  <Link href={`/post/${post.slug}`} className="block">
                    <h3 className="text-lg font-semibold leading-snug group-hover:text-editorial-accent dark:group-hover:text-editorial-gold transition-colors font-serif text-neutral-900 dark:text-neutral-50 line-clamp-2">
                      {post.title}
                    </h3>
                  </Link>

                  <p className="text-xs text-neutral-600 dark:text-neutral-400 leading-relaxed font-sans line-clamp-3">
                    {post.summary}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between text-[10px] text-neutral-500 dark:text-neutral-400 font-sans pt-4 mt-4 border-t border-neutral-100 dark:border-neutral-900">
                <span className="font-medium">By {post.author?.name || 'Byline Desk'}</span>
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-editorial-accent" />
                    {formatReadingTime(post.readingTime)}
                  </span>
                  <BookmarkButton
                    postId={post._id}
                    postTitle={post.title}
                    postSlug={post.slug}
                    size="sm"
                  />
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      )}
    </div>
  );
}
