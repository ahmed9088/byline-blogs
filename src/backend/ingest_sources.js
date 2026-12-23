import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import {
  fetchCommonPileItems,
  fetchOpenAlexItems,
  fetchRssItems,
  fetchWikimediaItems,
} from './source_library/adapters.js';

dotenv.config();

const BATCH_SIZE = 50;
const MAX_LIMIT = 100000;
const SOURCES = new Set(['common-pile', 'wikimedia', 'openalex', 'rss']);

const parseArguments = (args) => {
  const options = { confirmImport: false, help: false };
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument === '--confirm-import') {
      options.confirmImport = true;
      continue;
    }
    if (argument === '--help' || argument === '-h') {
      options.help = true;
      continue;
    }
    if (!['--source', '--query', '--limit', '--offset', '--language'].includes(argument)) {
      throw new Error(`Unknown option: ${argument}`);
    }

    const value = args[index + 1];
    if (!value || value.startsWith('--')) throw new Error(`Missing value for ${argument}.`);
    options[argument.slice(2)] = value;
    index += 1;
  }

  return options;
};

const showHelp = () => {
  console.log(`Source library importer

By default this command only previews records. Persisting requires --confirm-import.
Records are stored privately as unreviewed source material, never as public posts.

Usage:
  npm run ingest:sources -- --source common-pile --limit 20
  npm run ingest:sources -- --source wikimedia --query "climate adaptation" --limit 20
  npm run ingest:sources -- --source openalex --query "climate adaptation" --limit 100
  npm run ingest:sources -- --source rss --limit 20

Append --confirm-import to save records. See README.md for environment and license requirements.`);
};

const parseLimit = (value) => {
  const limit = value === undefined ? 20 : Number(value);
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
    throw new Error(`--limit must be an integer from 1 to ${MAX_LIMIT}.`);
  }
  return limit;
};

const loadRssFeeds = () => {
  try {
    const feeds = JSON.parse(process.env.LICENSED_RSS_FEEDS || '[]');
    if (!Array.isArray(feeds)) throw new Error('expected a JSON array');
    return feeds;
  } catch (error) {
    throw new Error(`LICENSED_RSS_FEEDS must be valid JSON: ${error.message}`);
  }
};

const getItems = (options, limit) => {
  if (options.source === 'common-pile') {
    const offset = options.offset === undefined ? 0 : Number(options.offset);
    if (!Number.isSafeInteger(offset) || offset < 0) {
      throw new Error('--offset must be a non-negative integer.');
    }
    return fetchCommonPileItems({ limit, offset });
  }

  if (options.source === 'openalex') {
    if (!options.query?.trim()) throw new Error('OpenAlex imports require --query.');
    return fetchOpenAlexItems({
      limit,
      query: options.query.trim(),
      apiKey: process.env.OPENALEX_API_KEY,
    });
  }

  if (options.source === 'wikimedia') {
    if (!options.query?.trim()) throw new Error('Wikimedia imports require --query.');
    if (limit > 50) throw new Error('Wikimedia search is limited to 50 records per run.');
    return fetchWikimediaItems({
      limit,
      query: options.query.trim(),
      language: options.language || 'en',
      userAgent: process.env.WIKIMEDIA_USER_AGENT,
    });
  }

  return fetchRssItems({
    feeds: loadRssFeeds(),
    limit,
    userAgent: 'BylinesSourceLibrary/1.0',
  });
};

const getSupabaseClient = () => {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    throw new Error('To import records, set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in the private environment.');
  }

  return createClient(url, serviceRoleKey, { auth: { persistSession: false } });
};

const insertBatch = async (supabase, records) => {
  const { data, error } = await supabase
    .from('source_items')
    .upsert(records, {
      onConflict: 'source_type,source_key',
      ignoreDuplicates: true,
    })
    .select('id');

  if (error) {
    if (error.code === '42P01' || error.message?.includes('source_items')) {
      throw new Error('The source library table is missing. Run npm run setup:source-library first.');
    }
    throw error;
  }
  return data?.length || 0;
};

const main = async () => {
  const options = parseArguments(process.argv.slice(2));
  if (options.help) {
    showHelp();
    return;
  }
  if (!SOURCES.has(options.source)) {
    throw new Error(`Choose --source from: ${[...SOURCES].join(', ')}.`);
  }

  const limit = parseLimit(options.limit);
  const supabase = options.confirmImport ? getSupabaseClient() : null;
  let seen = 0;
  let inserted = 0;
  let batch = [];
  const samples = [];

  for await (const item of getItems(options, limit)) {
    seen += 1;
    if (samples.length < 3) {
      samples.push({ title: item.title, license: item.license_name, reuseType: item.reuse_type });
    }

    if (supabase) {
      batch.push(item);
      if (batch.length >= BATCH_SIZE) {
        inserted += await insertBatch(supabase, batch);
        batch = [];
      }
    }
  }

  if (supabase && batch.length > 0) {
    inserted += await insertBatch(supabase, batch);
  }

  console.log(`Fetched ${seen} ${options.source} source records.`);
  if (samples.length > 0) console.table(samples);
  if (supabase) {
    console.log(`Inserted ${inserted} new unreviewed source records. Existing source keys were left unchanged.`);
    console.log('No public posts were created.');
  } else {
    console.log('Preview only; nothing was written. Add --confirm-import to save unreviewed source records.');
  }
};

main().catch((error) => {
  console.error(`[Source Library] ${error.message}`);
  process.exitCode = 1;
});
