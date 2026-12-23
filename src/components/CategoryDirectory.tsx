"use client";

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Search } from 'lucide-react';
import type { ContentCategory } from '../lib/content-types';

interface CategoryDirectoryProps {
  categories: ContentCategory[];
  unavailable: boolean;
}

export default function CategoryDirectory({ categories, unavailable }: CategoryDirectoryProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const query = searchQuery.trim().toLocaleLowerCase();
  const filteredCategories = categories.filter((category) =>
    category.name.toLocaleLowerCase().includes(query) ||
    (category.description || '').toLocaleLowerCase().includes(query)
  );

  return (
    <div className="space-y-10 py-5">
      <header className="max-w-4xl border-b border-zinc-300 pb-8 dark:border-zinc-700">
        <p className="text-[10px] font-mono font-semibold uppercase tracking-[0.18em] text-editorial-accent dark:text-editorial-gold">
          Browse by subject
        </p>
        <h1 className="mt-3 text-4xl font-semibold font-serif tracking-tight text-neutral-900 dark:text-neutral-50 sm:text-5xl">
          Topics
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-neutral-600 dark:text-neutral-400 sm:text-lg">
          Find reporting, practical guides, and considered essays by the subject that interests you.
        </p>

        <label className="relative mt-6 block max-w-md">
          <span className="sr-only">Search topics</span>
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Search topics"
            className="w-full border border-zinc-300 bg-white px-10 py-3 text-sm text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-editorial-accent dark:border-zinc-700 dark:bg-zinc-950 dark:text-neutral-100 dark:focus:border-editorial-gold"
          />
        </label>
      </header>

      {unavailable ? (
        <p role="alert" className="border-y border-zinc-300 py-8 text-sm text-neutral-600 dark:border-zinc-700 dark:text-neutral-400">
          The topic directory could not be loaded. Please refresh the page to try again.
        </p>
      ) : filteredCategories.length === 0 ? (
        <p className="border-y border-zinc-300 py-8 text-sm text-neutral-600 dark:border-zinc-700 dark:text-neutral-400">
          {query ? `No topics match "${searchQuery.trim()}".` : 'No topics have been added yet.'}
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
          {filteredCategories.map((category) => (
            <Link
              key={category._id}
              href={`/category/${category.slug}`}
              className="group flex min-h-36 flex-col justify-between border-t border-zinc-300 py-5 dark:border-zinc-700"
            >
              <div>
                <h2 className="text-xl font-semibold font-serif text-neutral-900 transition-colors group-hover:text-editorial-accent dark:text-neutral-100 dark:group-hover:text-editorial-gold">
                  {category.name}
                </h2>
                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
                  {category.description || `Explore writing about ${category.name}.`}
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-editorial-accent dark:text-editorial-gold">
                Explore topic <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
