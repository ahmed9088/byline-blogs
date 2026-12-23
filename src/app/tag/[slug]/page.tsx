import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import TagArchiveClient from '../../../components/TagArchiveClient';
import type { ContentPost, ContentTag } from '../../../lib/content-types';
import { getPublicApiData } from '../../../lib/public-content';
import { SITE_URL } from '../../../lib/site';

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const tagName = slug.replace(/-/g, ' ');
  const title = `#${tagName} Articles`;
  const description = `Browse technical papers, research reports, and editorial publications tagged with #${tagName}.`;
  const url = `${SITE_URL}/tag/${slug}`;

  return {
    title,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title: `${title} | Bylines Journal`,
      description,
      url,
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
    },
  };
}

export default async function TagPage({ params }: PageProps) {
  const resolvedParams = await params;
  const { slug } = resolvedParams;
  const [tagsData, postsData] = await Promise.all([
    getPublicApiData<ContentTag>('/tags', 3600),
    getPublicApiData<ContentPost>(
      `/posts?tag=${encodeURIComponent(slug)}&status=published&limit=30`,
      60,
    ),
  ]);

  const tagName = tagsData?.tags?.find((tag) => tag.slug === slug)?.name;
  if (Array.isArray(tagsData?.tags) && !tagName) notFound();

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
      }))
    : [];

  return (
    <TagArchiveClient
      slug={slug}
      initialTagName={tagName || slug}
      initialPosts={posts}
    />
  );
}
