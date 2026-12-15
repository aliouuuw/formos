import { db } from '#/db/index'
import { campaigns } from '#/db/schema'
import { registerCampaigns } from '#/lib/campaigns'
import {
  DEFAULT_CAMPAIGN_AGENTS,
  DEFAULT_CONTACTED_LEAD_DEADLINE_HOURS,
  DEFAULT_NEW_LEAD_DEADLINE_HOURS,
} from '#/lib/campaigns/settings-types'
import type { CampaignConfig } from '#/lib/campaigns/types'

type CampaignRow = typeof campaigns.$inferSelect

/** A DB campaign as a registry config. Agents, WhatsApp and deadlines come from Paramètres. */
export function campaignFromRow(row: CampaignRow): CampaignConfig {
  return {
    id: row.id,
    name: row.name,
    shortName: row.shortName,
    description: row.description,
    landingPath: '/',
    utmCampaign: row.utmCampaign,
    forms: [],
    agents: DEFAULT_CAMPAIGN_AGENTS,
    conversionStatuses: ['souscrit', 'won'],
    sourceLabels: {},
    newLeadDeadlineHours: DEFAULT_NEW_LEAD_DEADLINE_HOURS,
    contactedLeadDeadlineHours: DEFAULT_CONTACTED_LEAD_DEADLINE_HOURS,
  }
}

// ponytail: per-process cache with a 30 s TTL. A campaign created on another
// server instance shows up here within 30 s. Upgrade path: drop the code
// registry and read campaigns from the DB everywhere.
const TTL_MS = 30_000
let loadedAt = 0
let loading: Promise<void> | null = null

export function ensureStoredCampaigns(force = false): Promise<void> {
  if (!force && Date.now() - loadedAt < TTL_MS) return Promise.resolve()
  loading ??= db
    .select()
    .from(campaigns)
    .orderBy(campaigns.createdAt)
    .then((rows) => {
      registerCampaigns(rows.map(campaignFromRow))
      loadedAt = Date.now()
    })
    .finally(() => {
      loading = null
    })
  return loading
}
