import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import CategoryArchiveClient from '../../../components/CategoryArchiveClient';
import type { ContentCategory, ContentPost } from '../../../lib/content-types';
import { getPublicApiData } from '../../../lib/public-content';
import { SITE_URL } from '../../../lib/site';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;

  const data = await getPublicApiData<ContentCategory>('/categories', 3600);
  const category = data?.categories?.find((item) => item.slug === slug);
  if (category) {
    const title = `${category.name} Section Archive`;
    const description = category.description || `Browse curated technical essays, research reports, and analysis in ${category.name}.`;
    const url = `${SITE_URL}/category/${slug}`;

    return {
      title,
      description,
      alternates: {
        canonical: url,
      },
      openGraph: {
        type: 'website',
        url,
        title: `${title} | Bylines Journal`,
        description,
        siteName: 'Bylines.dev Journal',
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
      },
    };
  }

  const fallbackName = slug.replace(/-/g, ' ');
  return {
    title: `${fallbackName} Section Archive`,
    description: `Explore published articles and research papers in ${fallbackName}.`,
    alternates: {
      canonical: `${SITE_URL}/category/${slug}`,
    },
  };
}

export default async function CategoryPage({ params }: PageProps) {
  const resolvedParams = await params;
  const { slug } = resolvedParams;
  const [categoriesData, postsData] = await Promise.all([
    getPublicApiData<ContentCategory>('/categories', 3600),
    getPublicApiData<ContentPost>(
      `/posts?category=${encodeURIComponent(slug)}&status=published&limit=30`,
      60,
    ),
  ]);

  const category = categoriesData?.categories?.find((item) => item.slug === slug);
  if (Array.isArray(categoriesData?.categories) && !category) notFound();

  const initialCategory = category || {
    _id: '',
    name: slug.replace(/-/g, ' '),
    slug,
    description: '',
  };
  const posts = Array.isArray(postsData?.posts)
    ? postsData.posts.map((post) => ({
        _id: post._id,
        title: post.title,
        slug: post.slug,
        summary: post.summary,
        featuredImage: post.featuredImage,
        category: post.category,
        author: post.author,
        readingTime: post.readingTime,
        isPremium: post.isPremium,
      }))
    : [];

  return <CategoryArchiveClient slug={slug} initialCategory={initialCategory} initialPosts={posts} />;
}
