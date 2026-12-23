CREATE TABLE IF NOT EXISTS public.source_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_type TEXT NOT NULL CHECK (source_type IN ('common_pile_news', 'wikimedia', 'openalex', 'rss')),
  source_key TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT,
  source_url TEXT NOT NULL CHECK (source_url ~ '^https://'),
  author TEXT,
  published_at TIMESTAMPTZ,
  license_name TEXT NOT NULL,
  license_url TEXT NOT NULL CHECK (license_url ~ '^https://'),
  attribution TEXT NOT NULL,
  reuse_type TEXT NOT NULL CHECK (reuse_type IN ('licensed_content', 'metadata_only')),
  content_text TEXT,
  review_status TEXT NOT NULL DEFAULT 'unreviewed'
    CHECK (review_status IN ('unreviewed', 'approved', 'rejected')),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  imported_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (source_type, source_key)
);

CREATE INDEX IF NOT EXISTS source_items_review_status_idx
  ON public.source_items (review_status, imported_at DESC);

CREATE INDEX IF NOT EXISTS source_items_source_type_idx
  ON public.source_items (source_type, imported_at DESC);

ALTER TABLE public.source_items ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.source_items FROM anon, authenticated;
GRANT ALL ON TABLE public.source_items TO service_role;
