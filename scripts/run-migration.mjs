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

  // Run migration
  const migrationSQL = readFileSync(
    resolve(__dirname, '../supabase/migrations/00001_initial_schema.sql'),
    'utf-8',
  )
  console.log('Running migration...')
  await client.query(migrationSQL)
  console.log('Migration applied successfully')

  // Insert admin user into public.users
  const insertSQL = `
    INSERT INTO public.users (id, full_name, email, role, is_active)
    VALUES ('b26c7598-3195-4f61-a129-ea4b271b13a4', 'Gabriel Aurelio Gipp', 'gabrielgipp04@gmail.com', 'admin', true)
    ON CONFLICT (id) DO NOTHING;
  `
  console.log('Creating admin user record...')
  await client.query(insertSQL)
  console.log('Admin user created')

  await client.end()
}

run().catch((err) => {
  console.error('Error:', err.message)
  process.exit(1)
})
