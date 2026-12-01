/**
 * Recompute lead names from saved answers (e.g. separate "Prénom" + "Nom" fields
 * that were stored as the last name only).
 *
 * Usage:
 *   bun run scripts/backfill-lead-names.ts            # dry run, prints changes
 *   bun run scripts/backfill-lead-names.ts --apply    # writes changes
 */
import { config } from 'dotenv'
import { and, eq } from 'drizzle-orm'

config({ path: ['.env.local', '.env'] })

const { db } = await import('#/db/index')
const { formDefinitionSnapshots, leads } = await import('#/db/schema')
const { extractLeadFields } = await import('#/lib/leads')
const { isBulletinFormSlug } = await import('#/lib/ipo-bulletin')

const apply = process.argv.includes('--apply')

const rows = await db.query.leads.findMany({
  columns: { id: true, name: true, formId: true },
  with: {
    form: { columns: { slug: true, definition: true } },
    submission: { columns: { answers: true, formVersion: true } },
  },
})

let changed = 0
for (const lead of rows) {
  // Bulletin names come from a dedicated helper at submit time; leave them.
  if (isBulletinFormSlug(lead.form.slug)) continue

  const snapshot = await db.query.formDefinitionSnapshots.findFirst({
    where: and(
      eq(formDefinitionSnapshots.formId, lead.formId),
      eq(formDefinitionSnapshots.version, lead.submission.formVersion),
    ),
  })
  const definition = snapshot?.definition ?? lead.form.definition
  const next = extractLeadFields(definition, lead.submission.answers).name
  if (!next || next === lead.name) continue

  changed += 1
  console.log(`${lead.id.slice(0, 8)}  ${lead.form.slug}  "${lead.name ?? ''}" -> "${next}"`)
  if (apply) {
    await db.update(leads).set({ name: next }).where(eq(leads.id, lead.id))
  }
}

console.log(`${changed} lead(s) ${apply ? 'updated' : 'would change (dry run, add --apply)'}`)
process.exit(0)
