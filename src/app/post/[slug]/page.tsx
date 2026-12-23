import React from 'react';
import type { Metadata } from 'next';
import PostDetails from '../../../components/PostDetails';
import { notFound } from 'next/navigation';
import type { ContentPost } from '../../../lib/content-types';
import { getPublicApiUrl, SITE_URL } from '../../../lib/site';

interface PageProps {
  params: Promise<{ slug: string }>;
}

interface PostResponse {
  success: boolean;
  post: ContentPost;
  related?: ContentPost[];
}

async function getPost(slug: string): Promise<PostResponse | null> {
  const response = await fetch(getPublicApiUrl(`/posts/slug/${encodeURIComponent(slug)}`), {
    next: { revalidate: 60 },
  });

  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(`Post API returned ${response.status} for "${slug}"`);
  }

  const data: PostResponse = await response.json();
  if (!data.success || !data.post || data.post.status !== 'published') return null;
  return data;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;

  try {
    const data = await getPost(slug);
    if (data?.success && data.post) {
      const post = data.post;
      const title = post.seo?.metaTitle || post.title;
      const description = post.seo?.metaDescription || post.summary || "Independent technical essay and research report on Bylines.dev.";
      const url = `${SITE_URL}/post/${slug}`;
      const image = post.featuredImage || "https://images.unsplash.com/photo-1513542789411-b6a5d4f31634?auto=format&fit=crop&w=1200&h=630&q=80";
      const tags = Array.isArray(post.tags)
        ? post.tags.map((tag) => typeof tag === 'object' ? tag.name : tag)
        : [];
      const isLicensedReprint = Boolean(post.seo?.sourceItemId);
      const authorName = isLicensedReprint
        ? post.seo?.sourceAuthor || post.seo?.sourcePublisher || 'Source contributors'
        : post.author?.name || 'Bylines.dev Desk';

      return {
        title: { absolute: title },
        description,
        keywords: tags.length > 0 ? tags : ['technical journalism', 'research'],
        authors: [isLicensedReprint
          ? { name: authorName }
          : { name: authorName, url: `${SITE_URL}/author/${post.author?._id || ''}` }],
        publisher: 'Bylines.dev Journal',
        alternates: { canonical: url },
        openGraph: {
          type: 'article',
          url,
          title,
          description,
          siteName: 'Bylines.dev Journal',
          publishedTime: post.publishedAt,
          modifiedTime: post.updatedAt || post.publishedAt,
          authors: [authorName],
          section: post.category?.name || 'Technical Journal',
          images: [{ url: image, width: 1200, height: 630, alt: title }],
        },
        twitter: {
          card: 'summary_large_image',
          title,
          description,
          creator: '@bylines_dev',
          site: '@bylines_dev',
          images: [image],
        },
        robots: {
          index: true,
          follow: true,
          googleBot: {
            index: true,
            follow: true,
            'max-image-preview': 'large',
            'max-snippet': -1,
          },
        },
      };
    }
  } catch (err) {
    console.error('Failed to generate post metadata server-side:', err);
  }

  return {
    title: { absolute: 'Article unavailable | Bylines Journal' },
    description: 'Independent engineering papers, technical journalism, and research reports.',
    robots: { index: false, follow: false },
  };
}

export default async function PostPage({ params }: PageProps) {
  const { slug } = await params;
  const data = await getPost(slug);
  if (!data?.success || !data.post) notFound();

  return <PostDetails slug={slug} initialPost={data.post} initialRelated={data.related || []} />;
}
