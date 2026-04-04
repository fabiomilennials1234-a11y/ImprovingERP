import pg from 'pg'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))

const client = new pg.Client({
  connectionString: `postgresql://postgres:${process.argv[2]}@db.pyybkelbylxhusuaybce.supabase.co:5432/postgres`,
  ssl: { rejectUnauthorized: false },
})

async function run() {
  await client.connect()
  console.log('Connected to database')

  // Migration 00002
  console.log('\n=== Applying 00002_pipeline_stages.sql ===')
  const m2 = readFileSync(
    resolve(__dirname, '../supabase/migrations/00002_pipeline_stages.sql'),
    'utf-8',
  )
  await client.query(m2)
  console.log('00002 applied')

  // Migration 00003
  console.log('\n=== Applying 00003_notification_triggers.sql ===')
  const m3 = readFileSync(
    resolve(__dirname, '../supabase/migrations/00003_notification_triggers.sql'),
    'utf-8',
  )
  await client.query(m3)
  console.log('00003 applied')

  // Verify
  console.log('\n=== Verifying ===')
  const res = await client.query(
    "SELECT column_name FROM information_schema.columns WHERE table_name = 'kanban_cards' AND column_name = 'stage_entered_at'"
  )
  console.log(`stage_entered_at column: ${res.rows.length > 0 ? 'EXISTS' : 'MISSING'}`)

  const triggers = await client.query(
    "SELECT tgname FROM pg_trigger WHERE tgname LIKE 'notify_%' OR tgname = 'kanban_cards_stage_entered_at'"
  )
  console.log(`Triggers found: ${triggers.rows.map(r => r.tgname).join(', ')}`)

  await client.end()
  console.log('\nDone!')
}

run().catch((err) => {
  console.error('Error:', err.message)
  process.exit(1)
})
