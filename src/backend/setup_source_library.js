import pg from 'pg';
import dotenv from 'dotenv';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

dotenv.config();

const { Client } = pg;

const setup = async () => {
  const connectionString = process.env.SUPABASE_DB_URL;
  if (!connectionString) {
    throw new Error('Set SUPABASE_DB_URL in the private environment before running the source library migration.');
  }
  const certificatePath = process.env.SUPABASE_DB_SSL_CA;
  if (!certificatePath) {
    throw new Error('Download the Supabase server CA certificate and set SUPABASE_DB_SSL_CA to its local path.');
  }

  const migration = await readFile(new URL('./migrations/source_items.sql', import.meta.url), 'utf8');
  const ca = await readFile(resolve(process.cwd(), certificatePath), 'utf8');
  if (!ca.includes('-----BEGIN CERTIFICATE-----')) {
    throw new Error('SUPABASE_DB_SSL_CA must point to a PEM-encoded Supabase CA certificate.');
  }

  const connectionUrl = new URL(connectionString);
  connectionUrl.searchParams.delete('sslmode');
  connectionUrl.searchParams.delete('sslrootcert');
  const client = new Client({
    connectionString: connectionUrl.toString(),
    ssl: { ca, rejectUnauthorized: true },
  });
  let connected = false;

  try {
    await client.connect();
    connected = true;
    await client.query(migration);
    console.log('Private source_items table is ready.');
  } finally {
    if (connected) await client.end();
  }
};

setup().catch((error) => {
  console.error(`[Source Library Setup] ${error.message}`);
  process.exitCode = 1;
});
