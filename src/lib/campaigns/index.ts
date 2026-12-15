import { bridgeBankIpoCampaign } from '#/lib/campaigns/bridge-bank-ipo'
import { corisBankIpoCampaign } from '#/lib/campaigns/coris-bank-ipo'
import { corisBankBeninIpoCampaign } from '#/lib/campaigns/coris-bank-benin-ipo'
import type { CampaignConfig, CampaignFormBinding } from '#/lib/campaigns/types'

const CAMPAIGNS: CampaignConfig[] = [corisBankBeninIpoCampaign, corisBankIpoCampaign, bridgeBankIpoCampaign]

const byId = new Map(CAMPAIGNS.map((c) => [c.id, c]))
const byFormSlug = new Map<string, { campaign: CampaignConfig; form: CampaignFormBinding }>()

for (const campaign of CAMPAIGNS) {
  for (const form of campaign.forms) {
    byFormSlug.set(form.slug, { campaign, form })
  }
}

/**
 * Add campaigns created from the admin (DB) to the registry. Server only:
 * the store calls it before each oRPC request. Code campaigns keep their id.
 */
export function registerCampaigns(extra: CampaignConfig[]) {
  for (const campaign of extra) {
    if (byId.has(campaign.id)) continue
    CAMPAIGNS.push(campaign)
    byId.set(campaign.id, campaign)
  }
}

export function listCampaigns(): CampaignConfig[] {
  return CAMPAIGNS
}

export function getCampaignById(id: string): CampaignConfig | undefined {
  return byId.get(id)
}

export function getCampaignByFormSlug(slug: string): CampaignConfig | undefined {
  return byFormSlug.get(slug)?.campaign
}

export function getFormBinding(slug: string): CampaignFormBinding | undefined {
  return byFormSlug.get(slug)?.form
}

/** Resolve campaign from form.campaignId or form slug fallback. */
export function resolveCampaign(input: {
  campaignId?: string | null
  formSlug?: string | null
}): CampaignConfig | undefined {
  if (input.campaignId) {
    const byCampaignId = getCampaignById(input.campaignId)
    if (byCampaignId) return byCampaignId
  }
  if (input.formSlug) return getCampaignByFormSlug(input.formSlug)
  return undefined
}

export function isCampaignFormSlug(slug: string): boolean {
  return byFormSlug.has(slug)
}

/** Stored campaign id wins. Slug binding covers forms created before assignment. */
export function resolveFormCampaignId(form: {
  campaignId?: string | null
  slug: string
}): string | undefined {
  // Trust the stored id: admin-created campaigns are not in the client registry.
  if (form.campaignId) return form.campaignId
  return byFormSlug.get(form.slug)?.campaign.id
}

/** Forms saved on this campaign whose slug is not in the registry binding. */
export function extraFormsForCampaign<
  T extends { slug: string; campaignId?: string | null; status: string },
>(campaign: { id: string; forms: Array<{ slug: string }> }, forms: T[]): T[] {
  const slugs = new Set(campaign.forms.map((form) => form.slug))
  return forms.filter(
    (form) =>
      form.campaignId === campaign.id && !slugs.has(form.slug) && form.status !== 'archived',
  )
}

export type { CampaignConfig, CampaignFormBinding, CampaignAgent, LeadInsights, LeadRole } from '#/lib/campaigns/types'
export { LEAD_ROLES } from '#/lib/campaigns/types'
export { agentLabel, agentOptions, parseAgentNames, slugifyAgent } from '#/lib/campaigns/agents'
export { BRIDGE_BANK_IPO_CAMPAIGN_ID, bridgeBankIpoCampaign } from '#/lib/campaigns/bridge-bank-ipo'
export { CORIS_BANK_IPO_CAMPAIGN_ID, corisBankIpoCampaign } from '#/lib/campaigns/coris-bank-ipo'
export {
  CORIS_BANK_BENIN_IPO_CAMPAIGN_ID,
  corisBankBeninIpoCampaign,
} from '#/lib/campaigns/coris-bank-benin-ipo'

export function slugifyCampaignId(value: string): string {
  return (
    value
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'campagne'
  )
}

/** First free id: `slug`, then `slug-2`, `slug-3`, … across code and DB campaigns. */
export function uniqueCampaignId(base: string): string {
  const taken = new Set(listCampaigns().map((c) => c.id))
  if (!taken.has(base)) return base
  let n = 2
  while (taken.has(`${base}-${n}`)) n += 1
  return `${base}-${n}`
}
