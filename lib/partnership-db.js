const { Pool } = require('pg');

// DATABASE_URL is the canonical production connection shared with Genovate.
// Keep PARTNERSHIP_DATABASE_URL only as a backwards-compatible local override.
const databaseUrl = process.env.DATABASE_URL || process.env.PARTNERSHIP_DATABASE_URL;
const poolConfig = databaseUrl
  ? { connectionString: databaseUrl, ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : undefined }
  : {
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT || 5432),
      user: process.env.DB_USER || 'genovate',
      password: process.env.DB_PASSWORD || 'genovate123',
      database: process.env.DB_NAME || 'genovate',
    };

const pool = new Pool({ ...poolConfig, max: Number(process.env.PARTNERSHIP_DB_POOL_SIZE || 5), connectionTimeoutMillis: 5000 });
let schemaPromise;

async function ensureSchema() {
  if (!schemaPromise) {
    schemaPromise = pool.query(`
      CREATE TABLE IF NOT EXISTS partnership_inquiries (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        first_name TEXT NOT NULL,
        last_name TEXT NOT NULL,
        email TEXT NOT NULL,
        organization TEXT NOT NULL,
        role TEXT,
        kind TEXT NOT NULL CHECK (kind IN ('partnership', 'application')),
        objective TEXT,
        application TEXT,
        request_type TEXT,
        message TEXT NOT NULL,
        raw_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
        metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
        status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewed', 'archived')),
        submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_partnership_inquiries_submitted_at ON partnership_inquiries (submitted_at DESC);
      CREATE INDEX IF NOT EXISTS idx_partnership_inquiries_status ON partnership_inquiries (status);
    `).catch((error) => {
      schemaPromise = undefined;
      throw error;
    });
  }
  await schemaPromise;
}

async function savePartnershipInquiry(inquiry, rawPayload, metadata = {}) {
  await ensureSchema();
  const result = await pool.query(
    `INSERT INTO partnership_inquiries
      (first_name, last_name, email, organization, role, kind, objective, application, request_type, message, raw_payload, metadata)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11::jsonb, $12::jsonb)
     RETURNING id, status, submitted_at`,
    [
      inquiry.firstName,
      inquiry.lastName,
      inquiry.email,
      inquiry.organization,
      inquiry.role || null,
      inquiry.kind,
      inquiry.objective || null,
      inquiry.application || null,
      inquiry.requestType || null,
      inquiry.message,
      JSON.stringify(rawPayload || {}),
      JSON.stringify(metadata || {}),
    ],
  );
  return result.rows[0];
}

module.exports = { savePartnershipInquiry, pool, ensureSchema };
