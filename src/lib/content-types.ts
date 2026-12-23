export interface ContentReference {
  _id?: string;
  name?: string;
  slug?: string;
  profileImage?: string;
  bio?: string;
}

export interface ContentTag {
  name: string;
  slug?: string;
}

export interface ContentPost {
  _id: string;
  title: string;
  slug: string;
  summary?: string;
  content?: string;
  featuredImage?: string;
  category?: ContentReference | null;
  author?: ContentReference | null;
  readingTime?: number | string;
  status?: string;
  updatedAt?: string;
  publishedAt?: string;
  isFeatured?: boolean;
  isPremium?: boolean;
  likesCount?: number;
  seo?: {
    metaTitle?: string;
    metaDescription?: string;
    sourceItemId?: string;
    sourceType?: string;
    sourceAuthor?: string;
    sourcePublisher?: string;
    sourceUrl?: string;
    licenseName?: string;
    licenseUrl?: string;
    sourcePublishedAt?: string | null;
    sourceFormat?: 'licensed_reprint' | 'reference_brief';
  };
  tags?: Array<string | ContentTag>;
  tableOfContents?: Array<{ id: string }>;
}

export interface ContentCategory {
  _id: string;
  name: string;
  slug: string;
  description?: string;
  updatedAt?: string;
  postCount?: number;
}

export interface ContentApiResponse<T> {
  success: boolean;
  posts?: T[];
  categories?: T[];
  tags?: T[];
  pages?: number;
  total?: number;
}
