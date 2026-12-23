"use client";

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Clock, ArrowRight, Layers, Cpu, Layout, Brain, Shield, LineChart,
  Activity, Trophy, Film, Compass, Globe, Book, Atom, MapPin, Utensils, Palette
} from 'lucide-react';
import { motion } from 'framer-motion';
import BookmarkButton from '../components/BookmarkButton';
import NewsletterInline from '../components/NewsletterInline';
import type { ContentCategory, ContentPost } from '../lib/content-types';
import { formatReadingTime } from '../lib/reading-time';

const getCategoryIcon = (slug: string) => {
  switch (slug) {
    case 'systems-engineering': return <Cpu className="w-3.5 h-3.5" />;
    case 'modern-design': return <Layout className="w-3.5 h-3.5" />;
    case 'artificial-intelligence': return <Brain className="w-3.5 h-3.5" />;
    case 'cyber-security-privacy': return <Shield className="w-3.5 h-3.5" />;
    case 'business-wealth': return <LineChart className="w-3.5 h-3.5" />;
    case 'health-neuroscience': return <Activity className="w-3.5 h-3.5" />;
    case 'sports-analytics': return <Trophy className="w-3.5 h-3.5" />;
    case 'entertainment-media': return <Film className="w-3.5 h-3.5" />;
    case 'social-lifestyle': return <Compass className="w-3.5 h-3.5" />;
    case 'news-geopolitics': return <Globe className="w-3.5 h-3.5" />;
    case 'literature-philosophy': return <Book className="w-3.5 h-3.5" />;
    case 'science-future-tech': return <Atom className="w-3.5 h-3.5" />;
    case 'travel-exploration': return <MapPin className="w-3.5 h-3.5" />;
    case 'food-gastronomy': return <Utensils className="w-3.5 h-3.5" />;
    case 'arts-culture': return <Palette className="w-3.5 h-3.5" />;
    default: return <Layers className="w-3.5 h-3.5" />;
  }
};

interface HomePageClientProps {
  featuredPost: ContentPost | null;
  trendingPosts: ContentPost[];
  latestPosts: ContentPost[];
  categories: ContentCategory[];
  currentDate: string;
}

export default function HomePageClient({
  featuredPost,
  trendingPosts,
  latestPosts,
  categories,
  currentDate,
}: HomePageClientProps) {
  const [activeCategory, setActiveCategory] = useState('all');

  const filteredPosts = activeCategory === 'all'
    ? latestPosts
    : latestPosts.filter(p => p.category?.slug === activeCategory);

  return (
    <div className="space-y-14 pb-16">
      {/* ------------------------------------------------------------- */}
      {/* CLASSIC HUMAN MASTHEAD & HERO SECTION                         */}
      {/* ------------------------------------------------------------- */}
      <section className="pt-2 pb-10 border-b border-zinc-300 dark:border-zinc-700 space-y-7">

        {/* Editorial Date & Masthead Bar */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[11px] font-mono tracking-tight text-neutral-500 dark:text-neutral-400 border-b border-zinc-300 dark:border-zinc-700 pb-3">
          <span>Independent journal</span>
          <span>{currentDate}</span>
          <span className="hidden sm:inline">Ideas, evidence, and the people behind the work</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center gap-3 border-y border-zinc-300 dark:border-zinc-700 py-3 text-sm">
          <div className="flex items-center gap-2.5">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-editorial-accent dark:text-editorial-gold">
              From the desk
            </span>
          </div>
          <p className="min-w-0 text-xs sm:text-sm text-neutral-600 dark:text-neutral-300 leading-relaxed">
            New reporting and essays, selected by the Bylines editors.
          </p>
          <Link
            href="/daily-news"
            className="inline-flex w-fit items-center gap-1 text-xs font-semibold text-editorial-accent dark:text-editorial-gold hover:underline"
          >
            <span>Read the latest</span>
            <ArrowRight className="w-3 h-3" />
          </Link>
        </div>

        {/* Primary SEO H1 & Publication Headline */}
        <div className="space-y-3 max-w-4xl pt-2">
          <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-editorial-accent dark:text-editorial-gold">
            Independent publication
          </span>

          <h1 className="max-w-4xl text-4xl sm:text-5xl lg:text-6xl font-serif font-semibold text-neutral-900 dark:text-neutral-50 tracking-tight leading-[1.05]">
            Technology, told by the people who build it.
          </h1>

          <p className="text-base sm:text-lg font-serif text-neutral-600 dark:text-neutral-300 max-w-2xl leading-relaxed">
            Clear-eyed reporting and thoughtful essays on software, science, security, and the people behind the work.
          </p>
        </div>

        {/* Lead Story Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-4">

          {/* Main Lead Essay (8 Cols) */}
          <div className="lg:col-span-8">
            {featuredPost ? (
              <motion.article
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className="group flex flex-col justify-between border border-zinc-300 dark:border-zinc-700 rounded-xl bg-white/70 dark:bg-zinc-950/40 p-5 sm:p-7 transition-colors hover:border-editorial-accent/50 dark:hover:border-editorial-gold/50"
              >
                {featuredPost.featuredImage && (
                  <div className="overflow-hidden rounded-xl aspect-[16/9] mb-5 bg-neutral-100 dark:bg-zinc-900">
                    <Link href={`/post/${featuredPost.slug}`}>
                      <img
                        src={featuredPost.featuredImage}
                        alt={featuredPost.title}
                        className="w-full h-full object-cover group-hover:scale-[1.01] transition-transform duration-500"
                        fetchPriority="high"
                      />
                    </Link>
                  </div>
                )}

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono uppercase tracking-widest font-semibold text-editorial-accent dark:text-editorial-gold">
                      {featuredPost.category?.name || 'Featured Essay'}
                    </span>
                    <BookmarkButton
                      postId={featuredPost._id}
                      postTitle={featuredPost.title}
                      postSlug={featuredPost.slug}
                      size="sm"
                    />
                  </div>

                  <Link href={`/post/${featuredPost.slug}`} className="block">
                    <h2 className="text-xl sm:text-2xl font-serif font-bold text-neutral-900 dark:text-neutral-50 group-hover:text-editorial-accent dark:group-hover:text-editorial-gold transition-colors leading-snug">
                      {featuredPost.title}
                    </h2>
                  </Link>

                  <p className="text-xs sm:text-sm font-sans text-neutral-600 dark:text-neutral-400 line-clamp-3 leading-relaxed">
                    {featuredPost.summary}
                  </p>

                  <div className="flex items-center justify-between text-[11px] text-neutral-500 dark:text-neutral-400 pt-3 border-t border-zinc-100 dark:border-zinc-900 font-sans">
                    <span className="font-medium">By {featuredPost.author?.name || 'Byline Desk'}</span>
                    <span className="flex items-center gap-1 font-mono text-[10px]">
                      <Clock className="w-3 h-3 text-editorial-accent" />
                      {formatReadingTime(featuredPost.readingTime)}
                    </span>
                  </div>
                </div>
              </motion.article>
            ) : (
              <div className="h-[400px] rounded-2xl bg-neutral-100 dark:bg-zinc-900 animate-pulse flex items-center justify-center text-xs text-neutral-400 font-serif">
                Loading Lead Publication...
              </div>
            )}
          </div>

          {/* Selected Reading Stream (4 Cols) */}
          <div className="lg:col-span-4 space-y-5">
            <div className="border-t-2 border-neutral-900 dark:border-neutral-100 pt-4 space-y-4">
              <div className="border-b border-zinc-300 dark:border-zinc-700 pb-2.5">
                <h3 className="text-lg font-serif font-semibold text-neutral-900 dark:text-neutral-100">
                  Selected Reading
                </h3>
              </div>

              <div className="space-y-4 divide-y divide-zinc-100 dark:divide-zinc-900">
                {trendingPosts.map((post, idx) => (
                  <div key={post._id || idx} className="pt-3.5 first:pt-0 space-y-1 group">
                    <span className="text-[10px] font-mono text-neutral-400 block">
                      {String(idx + 1).padStart(2, '0')} · {post.category?.name}
                    </span>
                    <Link href={`/post/${post.slug}`} className="block">
                      <h4 className="text-xs sm:text-sm font-serif font-bold text-neutral-900 dark:text-neutral-100 group-hover:text-editorial-accent dark:group-hover:text-editorial-gold transition-colors leading-snug line-clamp-2">
                        {post.title}
                      </h4>
                    </Link>
                    <span className="text-[10px] text-neutral-500 font-sans block pt-0.5">
                      By {post.author?.name || 'Byline Desk'}
                    </span>
                  </div>
                ))}
              </div>

              <Link
                href="/posts"
                className="inline-flex items-center gap-2 text-xs py-2 font-semibold text-editorial-accent dark:text-editorial-gold hover:underline mt-2"
              >
                <span>View Archive</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ------------------------------------------------------------- */}
      {/* CATEGORY STREAM                                               */}
      {/* ------------------------------------------------------------- */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-300 dark:border-zinc-700 pb-3">
          <h2 className="text-2xl font-serif font-semibold text-neutral-900 dark:text-neutral-100">
            Latest stories
          </h2>

          {/* Minimal Category Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 no-scrollbar">
            <button
              onClick={() => setActiveCategory('all')}
              className={`px-3 py-1 rounded-full text-xs font-sans transition-colors ${
                activeCategory === 'all'
                  ? 'bg-neutral-900 text-white dark:bg-white dark:text-black font-semibold'
                  : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-zinc-900'
              }`}
            >
              All
            </button>
            {categories.slice(0, 6).map((cat) => (
              <button
                key={cat._id}
                onClick={() => setActiveCategory(cat.slug)}
                className={`px-3 py-1 rounded-full text-xs font-sans whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                  activeCategory === cat.slug
                    ? 'bg-neutral-900 text-white dark:bg-white dark:text-black font-semibold'
                    : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-zinc-900'
                }`}
              >
                {getCategoryIcon(cat.slug)}
                <span>{cat.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Clean Article Grid */}
        {filteredPosts.length === 0 ? (
          <div className="py-12 text-center text-xs text-neutral-500 font-serif italic border border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl">
            No articles found in this category section yet.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-10">
            {filteredPosts.slice(0, 9).map((post) => (
              <article
                key={post._id}
                className="flex flex-col justify-between group border-t border-zinc-300 dark:border-zinc-700 pt-4"
              >
                <div className="space-y-3">
                  {post.featuredImage && (
                    <div className="overflow-hidden rounded-md aspect-[16/10] bg-neutral-100 dark:bg-zinc-900">
                      <Link href={`/post/${post.slug}`}>
                        <img
                          src={post.featuredImage}
                          alt={post.title}
                          className="w-full h-full object-cover group-hover:scale-[1.01] transition-transform duration-300"
                        />
                      </Link>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <span className="text-[10px] font-mono uppercase text-editorial-accent dark:text-editorial-gold font-semibold">
                      {post.category?.name || 'Essay'}
                    </span>

                    <Link href={`/post/${post.slug}`} className="block">
                      <h3 className="text-sm sm:text-base font-serif font-bold text-neutral-900 dark:text-neutral-100 group-hover:text-editorial-accent dark:group-hover:text-editorial-gold transition-colors leading-snug line-clamp-2">
                        {post.title}
                      </h3>
                    </Link>

                    <p className="text-xs text-neutral-600 dark:text-neutral-400 font-sans line-clamp-3 leading-relaxed">
                      {post.summary}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[10px] text-neutral-500 dark:text-neutral-400 font-sans pt-3 mt-4 border-t border-zinc-100 dark:border-zinc-900">
                  <span>By {post.author?.name || 'Byline Desk'}</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[9px]">{formatReadingTime(post.readingTime)}</span>
                    <BookmarkButton
                      postId={post._id}
                      postTitle={post.title}
                      postSlug={post.slug}
                      size="sm"
                    />
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* ------------------------------------------------------------- */}
      {/* NEWSLETTER SUBSCRIPTION SECTION                               */}
      {/* ------------------------------------------------------------- */}
      <NewsletterInline />
    </div>
  );
}
