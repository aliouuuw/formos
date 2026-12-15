/**
 * Creates the published TPTG Togo callback form for the home page, or updates fields when they differ.
 *
 * Usage:
 *   bun run scripts/seed-tptg-form.ts
 *   DATABASE_URL='postgresql://...' bun run scripts/seed-tptg-form.ts
 */
import { isDeepStrictEqual } from 'node:util'
import { config } from 'dotenv'
import { eq } from 'drizzle-orm'

config({ path: ['.env.local', '.env'] })

console.log(`Database: ${new URL(process.env.DATABASE_URL ?? 'postgresql://localhost').host}`)

const { db } = await import('#/db/index')
const { formDefinitionSnapshots, forms } = await import('#/db/schema')
const { TPTG_IPO, createTptgCallbackFormDefinition } = await import('#/lib/ipo-tptg')
const { TPTG_TOGO_APE_CAMPAIGN_ID } = await import('#/lib/campaigns')

const definition = createTptgCallbackFormDefinition()
const existing = await db.query.forms.findFirst({ where: eq(forms.slug, TPTG_IPO.formSlug) })
if (existing) {
  if (isDeepStrictEqual(existing.definition, definition)) {
    console.log(`Form already up to date: /f/${TPTG_IPO.formSlug} (v${existing.version})`)
    process.exit(0)
  }
  const version = existing.version + 1
  await db.transaction(async (tx) => {
    await tx.update(forms).set({ definition, version, updatedAt: new Date() }).where(eq(forms.id, existing.id))
    await tx
      .insert(formDefinitionSnapshots)
      .values({ id: crypto.randomUUID(), formId: existing.id, version, definition })
  })
  console.log(`Updated form: /f/${TPTG_IPO.formSlug} (v${version})`)
  process.exit(0)
}

const owner = await db.query.user.findFirst({ columns: { id: true } })
if (!owner) throw new Error('No user in this database: create an admin first (bun run db:seed).')

const formId = crypto.randomUUID()
await db.transaction(async (tx) => {
  await tx.insert(forms).values({
    id: formId,
    title: 'APE TPTG Togo - Demande de rappel',
    slug: TPTG_IPO.formSlug,
    status: 'published',
    campaignId: TPTG_TOGO_APE_CAMPAIGN_ID,
    definition,
    version: 1,
    createdBy: owner.id,
    publishedAt: new Date(),
  })
  await tx.insert(formDefinitionSnapshots).values({ id: crypto.randomUUID(), formId, version: 1, definition })
})
console.log(`Created published form: /f/${TPTG_IPO.formSlug}`)
process.exit(0)