#!/usr/bin/env node
// Exports a full SQL dump of the Supabase database (schema + data) to
// backups/<timestamp>.sql. Run manually (`npm run backup`) or from a
// scheduled GitHub Action / cron job.
//
// Requires SUPABASE_DB_URL to be set to the project's Postgres connection
// string (Project Settings > Database > Connection string, "URI" mode) —
// never commit this value; pass it as an environment variable or secret.

const { execFileSync } = require('node:child_process')
const fs = require('node:fs')
const path = require('node:path')

const dbUrl = process.env.SUPABASE_DB_URL
if (!dbUrl) {
  console.error('Missing SUPABASE_DB_URL. Set it to your Supabase Postgres connection string.')
  process.exit(1)
}

const backupsDir = path.join(__dirname, '..', 'backups')
fs.mkdirSync(backupsDir, { recursive: true })

const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
const outFile = path.join(backupsDir, `salon-saas-${timestamp}.sql`)

const supabaseBin = path.join(
  __dirname,
  '..',
  'node_modules',
  '.bin',
  process.platform === 'win32' ? 'supabase.cmd' : 'supabase',
)

console.log(`Dumping database to ${outFile} ...`)
// `shell: true` is required on Windows to execute the .cmd shim; every
// argument here comes from this script's own trusted environment (the
// operator-provided SUPABASE_DB_URL and a path we constructed ourselves),
// never from untrusted external input.
execFileSync(supabaseBin, ['db', 'dump', '--db-url', dbUrl, '-f', outFile], {
  stdio: 'inherit',
  shell: true,
})
console.log('Backup complete.')
