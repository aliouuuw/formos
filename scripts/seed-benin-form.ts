/**
 * Creates the published Bénin callback form used by the home page, or updates its
 * fields (new version + snapshot) when they differ from the code. Safe to rerun.
 *
 * Usage:
 *   bun run scripts/seed-benin-form.ts                              # .env.local, then .env
 *   DATABASE_URL='postgresql://...' bun run scripts/seed-benin-form.ts   # another database
 * The first output line names the database host: check it.
 */
import { isDeepStrictEqual } from 'node:util'
import { config } from 'dotenv'
import { eq } from 'drizzle-orm'

config({ path: ['.env.local', '.env'] })

console.log(`Database: ${new URL(process.env.DATABASE_URL ?? 'postgresql://localhost').host}`)

const { db } = await import('#/db/index')
const { formDefinitionSnapshots, forms } = await import('#/db/schema')
const { BENIN_IPO, createBeninCallbackFormDefinition } = await import('#/lib/ipo-benin')
const { CORIS_BANK_BENIN_IPO_CAMPAIGN_ID } = await import('#/lib/campaigns')

const definition = createBeninCallbackFormDefinition()
const existing = await db.query.forms.findFirst({ where: eq(forms.slug, BENIN_IPO.formSlug) })
if (existing) {
  // Deep equality: jsonb does not keep key order.
  if (isDeepStrictEqual(existing.definition, definition)) {
    console.log(`Form already up to date: /f/${BENIN_IPO.formSlug} (v${existing.version})`)
    process.exit(0)
  }
  const version = existing.version + 1
  await db.transaction(async (tx) => {
    await tx.update(forms).set({ definition, version, updatedAt: new Date() }).where(eq(forms.id, existing.id))
    await tx
      .insert(formDefinitionSnapshots)
      .values({ id: crypto.randomUUID(), formId: existing.id, version, definition })
  })
  console.log(`Updated form: /f/${BENIN_IPO.formSlug} (v${version})`)
  process.exit(0)
}

const owner = await db.query.user.findFirst({ columns: { id: true } })
if (!owner) throw new Error('No user in this database: create an admin first (bun run db:seed).')

const formId = crypto.randomUUID()
await db.transaction(async (tx) => {
  await tx.insert(forms).values({
    id: formId,
    title: 'IPO Coris Bank Bénin - Demande de rappel',
    slug: BENIN_IPO.formSlug,
    status: 'published',
    campaignId: CORIS_BANK_BENIN_IPO_CAMPAIGN_ID,
    definition,
    version: 1,
    createdBy: owner.id,
    publishedAt: new Date(),
  })
  await tx.insert(formDefinitionSnapshots).values({ id: crypto.randomUUID(), formId, version: 1, definition })
})
console.log(`Created published form: /f/${BENIN_IPO.formSlug}`)
process.exit(0)
