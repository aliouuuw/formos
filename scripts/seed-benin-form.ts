/**
 * Creates the published Bénin callback form used by /coris-benin. Insert only:
 * an existing form with the same slug is left untouched.
 *
 * Usage:
 *   bun run scripts/seed-benin-form.ts                         # .env.local, then .env
 *   bunx dotenv -e .env.neon -- bun run scripts/seed-benin-form.ts
 */
import { config } from 'dotenv'
import { eq } from 'drizzle-orm'

config({ path: ['.env.local', '.env'] })

const { db } = await import('#/db/index')
const { formDefinitionSnapshots, forms } = await import('#/db/schema')
const { BENIN_IPO, createBeninCallbackFormDefinition } = await import('#/lib/ipo-benin')
const { CORIS_BANK_BENIN_IPO_CAMPAIGN_ID } = await import('#/lib/campaigns')

const existing = await db.query.forms.findFirst({ where: eq(forms.slug, BENIN_IPO.formSlug) })
if (existing) {
  console.log(`Form already exists: /f/${BENIN_IPO.formSlug} (${existing.status})`)
  process.exit(0)
}

const owner = await db.query.user.findFirst({ columns: { id: true } })
if (!owner) throw new Error('No user in this database: create an admin first (bun run db:seed).')

const formId = crypto.randomUUID()
const definition = createBeninCallbackFormDefinition()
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
