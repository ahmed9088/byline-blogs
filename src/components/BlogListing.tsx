"use client";

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { postsAPI, categoriesAPI } from '../services/api';
import { Clock, SlidersHorizontal, ChevronLeft, ChevronRight, Inbox } from 'lucide-react';
import SEOHead from './SEOHead';
import Breadcrumbs from './Breadcrumbs';
import { SkeletonCard } from './Skeleton';
import type { ContentCategory, ContentPost } from '../lib/content-types';
import { formatReadingTime } from '../lib/reading-time';

interface BlogListingProps {
  initialPosts: ContentPost[];
  initialCategories: ContentCategory[];
  initialPage: number;
  initialCategory: string;
  initialSearch: string;
  initialTotalPages: number;
}

export default function BlogListing({
  initialPosts,
  initialCategories,
  initialPage,
  initialCategory,
  initialSearch,
  initialTotalPages,
}: BlogListingProps) {
  const [posts, setPosts] = useState<ContentPost[]>(initialPosts);
  const [categories, setCategories] = useState<ContentCategory[]>(initialCategories);
  const [loading, setLoading] = useState(false);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [page, setPage] = useState(initialPage);
  const [category, setCategory] = useState(initialCategory);
  const [search, setSearch] = useState(initialSearch);
  const didInitialFetch = useRef(false);

  useEffect(() => {
    const syncFiltersFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const requestedPage = Number.parseInt(params.get('page') || '1', 10);
      setPage(Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1);
      setCategory(params.get('category') || '');
      setSearch(params.get('search') || '');
    };

    window.addEventListener('popstate', syncFiltersFromUrl);
    return () => window.removeEventListener('popstate', syncFiltersFromUrl);
  }, []);

  useEffect(() => {
    if (!didInitialFetch.current) {
      didInitialFetch.current = true;
      return;
    }

    const fetchListingData = async () => {
      setLoading(true);
      try {
        const params: { page: number; limit: number; status: string; category?: string; search?: string } = {
          page,
          limit: 9,
          status: 'published'
        };
        if (category) params.category = category;
        if (search) params.search = search;

        const postsRes = await postsAPI.getPosts(params);
        if (postsRes.data.success) {
          setPosts(postsRes.data.posts);
          setTotalPages(postsRes.data.pages);
        }

        const catRes = await categoriesAPI.getCategories();
        if (catRes.data.success) {
          setCategories(catRes.data.categories);
        }
      } catch (error) {
        console.error('Failed to load posts listing:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchListingData();
  }, [page, category, search]);

  const handleCategoryFilter = (catSlug: string) => {
    const params = new URLSearchParams(window.location.search);
    params.set('page', '1');
    if (catSlug) {
      params.set('category', catSlug);
    } else {
      params.delete('category');
    }
    window.history.pushState(null, '', `?${params.toString()}`);
    // Trigger popstate so state updates
    window.dispatchEvent(new Event('popstate'));
  };

  const handlePageChange = (newPage: number) => {
    if (newPage < 1 || newPage > totalPages) return;
    const params = new URLSearchParams(window.location.search);
    params.set('page', newPage.toString());
    window.history.pushState(null, '', `?${params.toString()}`);
    window.dispatchEvent(new Event('popstate'));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const activeCategoryName = categories.find(c => c.slug === category)?.name || '';

  return (
    <div className="space-y-8">
      <SEOHead 
        title={activeCategoryName ? `${activeCategoryName} Section` : 'Publications Archive'} 
        description={search ? `Search results for "${search}" in archives.` : 'Browse our collection of premium human-curated articles.'}
      />

      <div className="flex flex-col gap-2">
        <Breadcrumbs items={[{ label: 'Articles', href: '/posts' }]} />
        <div className="border-b border-zinc-300 dark:border-zinc-700 pb-6">
          <p className="mb-2 text-[10px] font-mono font-semibold uppercase tracking-[0.18em] text-editorial-accent dark:text-editorial-gold">
            Bylines archive
          </p>
          <h1 className="text-4xl sm:text-5xl font-semibold font-serif text-neutral-900 dark:text-neutral-50 tracking-tight">
            {search ? 'Search Findings' : activeCategoryName || 'Publications Archive'}
          </h1>
          <p className="text-sm sm:text-base text-neutral-600 dark:text-neutral-400 mt-3 max-w-2xl font-serif">
            {search 
              ? `Displaying archive entries matching keyword "${search}".` 
              : `Explore critical reviews, longform literature digests, and reports published in ${activeCategoryName || 'all sections'}.`
            }
          </p>
        </div>
      </div>

      {/* Category Filter Toolbar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-zinc-300 dark:border-zinc-700 pb-4">
        <span className="text-[10px] uppercase font-bold text-neutral-400 dark:text-neutral-500 mr-2 flex items-center">
          <SlidersHorizontal className="w-3.5 h-3.5 mr-1" /> Filters:
        </span>
        <button
          onClick={() => handleCategoryFilter('')}
          className={`text-[11px] px-3.5 py-1.5 tracking-wide font-semibold border rounded-full transition-colors ${
            !category 
              ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-neutral-100 dark:text-black dark:border-neutral-100' 
              : 'bg-transparent text-neutral-605 dark:text-neutral-400 border-neutral-200 dark:border-neutral-800 hover:border-neutral-450'
          }`}
        >
          All
        </button>
        {categories.map((cat) => (
          <button
            key={cat._id}
            onClick={() => handleCategoryFilter(cat.slug)}
            className={`text-[11px] px-3.5 py-1.5 tracking-wide font-semibold border rounded-full transition-colors flex items-center gap-1.5 ${
              category === cat.slug 
                ? 'bg-neutral-900 text-white border-neutral-900 dark:bg-neutral-100 dark:text-black dark:border-neutral-100' 
                : 'bg-transparent text-neutral-605 dark:text-neutral-400 border-neutral-200 dark:border-neutral-800 hover:border-neutral-450'
            }`}
          >
            <span>{cat.name}</span>
            <span className={`text-[9px] px-1.5 rounded-md ${category === cat.slug ? 'bg-neutral-750 text-white dark:bg-neutral-200' : 'bg-neutral-100 dark:bg-neutral-900 text-neutral-455'}`}>
              {cat.postCount || 0}
            </span>
          </button>
        ))}
      </div>

      {/* Grid of Articles */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-10">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : posts.length === 0 ? (
        <div className="py-24 flex flex-col justify-center items-center text-center gap-3">
          <div className="w-12 h-12 bg-neutral-100 dark:bg-neutral-900/50 border border-zinc-200/50 dark:border-zinc-850 flex items-center justify-center rounded-full text-neutral-400">
            <Inbox className="w-6 h-6" />
          </div>
          <p className="font-serif text-sm text-neutral-500 italic">
            No articles found matching the selected criteria.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-10">
          {posts.map((post) => (
            <article key={post._id} className="article-card flex flex-col group border-t border-zinc-300 dark:border-zinc-700 pt-4">
              {post.featuredImage && (
                <div className="overflow-hidden rounded-md mb-4 aspect-[16/10] bg-neutral-100 dark:bg-neutral-900">
                  <Link href={`/post/${post.slug}`}>
                    <img
                      src={post.featuredImage}
                      alt=""
                      className="w-full h-full object-cover group-hover:scale-[1.01] transition-transform duration-350"
                      loading="lazy"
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
              <div className="flex items-center space-x-3 text-[10px] text-neutral-450 dark:text-neutral-500 font-sans pt-4 mt-4 border-t border-neutral-100 dark:border-neutral-900">
                {post.author?.profileImage ? (
                  <img src={post.author.profileImage} alt="" className="w-4 h-4 rounded-full object-cover" />
                ) : (
                  <div className="w-4 h-4 rounded-full bg-neutral-200 dark:bg-neutral-800 flex items-center justify-center font-bold text-[7px] uppercase text-neutral-500">
                    {(post.author?.name || "?")[0]}
                  </div>
                )}
                <span className="font-bold text-neutral-650 dark:text-neutral-400">By {post.author?.name}</span>
                <span>•</span>
                <span className="flex items-center"><Clock className="w-3.5 h-3.5 mr-1 text-editorial-accent" /> {formatReadingTime(post.readingTime)}</span>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex justify-between items-center pt-8 border-t border-neutral-200/60 dark:border-neutral-800/60">
          <button
            onClick={() => handlePageChange(page - 1)}
            disabled={page === 1}
            className="flex items-center text-xs text-neutral-600 dark:text-neutral-400 hover:text-editorial-accent dark:hover:text-editorial-gold transition-colors disabled:opacity-30 font-semibold"
          >
            <ChevronLeft className="w-4 h-4 mr-1" /> Previous
          </button>
          <span className="text-xs text-neutral-400 font-medium">
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => handlePageChange(page + 1)}
            disabled={page === totalPages}
            className="flex items-center text-xs text-neutral-600 dark:text-neutral-400 hover:text-editorial-accent dark:hover:text-editorial-gold transition-colors disabled:opacity-30 font-semibold"
          >
            Next <ChevronRight className="w-4 h-4 ml-1" />
          </button>
        </div>
      )}
    </div>
  );
}
