import type { Metadata } from 'next';
import HomePageClient from '../components/HomePageClient';
import type { ContentApiResponse, ContentCategory, ContentPost } from '../lib/content-types';
import { getPublicApiUrl, SITE_URL } from '../lib/site';

export const revalidate = 60;

export const metadata: Metadata = {
  title: { absolute: 'Bylines Journal — Technical & Editorial Publishing' },
  description: 'Expert-driven engineering papers, technical journalism, and research reports covering systems architecture, AI models, cybersecurity, and design.',
  alternates: { canonical: SITE_URL },
  openGraph: {
    title: 'Bylines Journal — Technical & Editorial Publishing',
    description: 'Expert-driven engineering papers, technical journalism, and research reports covering systems architecture, AI models, cybersecurity, and design.',
    url: SITE_URL,
    type: 'website',
  },
};

async function fetchHomeData<T>(path: string, revalidateSeconds: number): Promise<ContentApiResponse<T> | null> {
  try {
    const response = await fetch(getPublicApiUrl(path), {
      next: { revalidate: revalidateSeconds },
    });

    if (!response.ok) {
      throw new Error(`API returned ${response.status} for ${path}`);
    }

    return await response.json() as ContentApiResponse<T>;
  } catch (error) {
    console.error(`Failed to load homepage data from ${path}:`, error);
    return null;
  }
}

function toHomeCardPost(post: ContentPost): ContentPost {
  return {
    _id: post._id,
    title: post.title,
    slug: post.slug,
    summary: post.summary,
    featuredImage: post.featuredImage,
    category: post.category,
    author: post.author,
    readingTime: post.readingTime,
    isFeatured: post.isFeatured,
  };
}

export default async function HomePage() {
  const [featuredData, latestData, categoryData] = await Promise.all([
    fetchHomeData<ContentPost>('/posts?featured=true&limit=1', 60),
    fetchHomeData<ContentPost>('/posts?limit=45', 60),
    fetchHomeData<ContentCategory>('/categories', 3600),
  ]);

  const latestPosts = latestData?.success && Array.isArray(latestData.posts)
    ? latestData.posts.map(toHomeCardPost)
    : [];
  const featuredPosts = featuredData?.success && Array.isArray(featuredData.posts)
    ? featuredData.posts.map(toHomeCardPost)
    : [];
  const categories = categoryData?.success && Array.isArray(categoryData.categories)
    ? categoryData.categories
    : [];
  const currentDate = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date());

  return (
    <HomePageClient
      featuredPost={featuredPosts[0] || latestPosts[0] || null}
      trendingPosts={latestPosts.slice(0, 4)}
      latestPosts={latestPosts}
      categories={categories}
      currentDate={currentDate}
    />
  );
}
