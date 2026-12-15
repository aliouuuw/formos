import { ORPCError } from '@orpc/server'
import { and, eq, inArray, ne, sql } from 'drizzle-orm'
import { z } from 'zod'

import { db } from '#/db/index'
import { campaigns as campaignsTable, forms, leads } from '#/db/schema'
import {
  agentOptions,
  getCampaignById,
  listCampaigns,
  resolveFormCampaignId,
  slugifyCampaignId,
  uniqueCampaignId,
} from '#/lib/campaigns'
import { campaignWhatsAppUrl } from '#/lib/campaigns/whatsapp'
import {
  getStoredCampaignSettings,
  listResolvedCampaigns,
  normalizeAgentsFromLabels,
  resolveCampaignConfig,
  saveCampaignSettings,
} from '#/lib/campaigns/settings'
import { ensureStoredCampaigns } from '#/lib/campaigns/store'
import {
  CONTACTED_LEAD_SLA_HOURS,
  NEW_LEAD_SLA_HOURS,
  resolveLeadDeadlines,
} from '#/lib/lead-admin'
import { authedContext, publicContext } from '#/orpc/context'

const agentSchema = z.object({
  id: z.string().max(64),
  label: z.string().min(1).max(120),
})

const deadlineHoursSchema = z.number().int().min(1).max(720)

const settingsInputSchema = z.object({
  campaignId: z.string().min(1),
  agents: z.array(agentSchema).max(50),
  whatsappNumber: z
    .string()
    .max(20)
    .regex(/^\d*$/, 'Numéro WhatsApp : chiffres uniquement (E.164 sans +)')
    .nullable()
    .optional(),
  newLeadDeadlineHours: deadlineHoursSchema.optional(),
  contactedLeadDeadlineHours: deadlineHoursSchema.optional(),
})

export type CampaignMetrics = {
  totalLeads: number
  convertedLeads: number
  conversionRate: number
  unassignedLeads: number
  agedLeads: number
  formsCount: number
}

const EMPTY_METRICS: CampaignMetrics = {
  totalLeads: 0,
  convertedLeads: 0,
  conversionRate: 0,
  unassignedLeads: 0,
  agedLeads: 0,
  formsCount: 0,
}

async function computeMetricsByCampaign(
  userId: string,
  campaigns: Array<NonNullable<Awaited<ReturnType<typeof resolveCampaignConfig>>>>,
): Promise<Map<string, CampaignMetrics>> {
  const userForms = await db.query.forms.findMany({
    where: eq(forms.createdBy, userId),
    columns: { id: true, slug: true, campaignId: true, status: true },
  })

  const formToCampaign = new Map<string, string>()
  for (const form of userForms) {
    const cid = resolveFormCampaignId(form)
    if (cid) formToCampaign.set(form.id, cid)
  }

  const metricsMap = new Map<string, CampaignMetrics>()
  const conversionSets = new Map<string, Set<string>>()
  for (const campaign of campaigns) {
    // Count real form rows only, like the forms page. Registry bindings without a row are not forms yet.
    const formsCount = userForms.filter(
      (form) => form.status !== 'archived' && formToCampaign.get(form.id) === campaign.id,
    ).length
    metricsMap.set(campaign.id, { ...EMPTY_METRICS, formsCount })
    conversionSets.set(campaign.id, new Set(campaign.conversionStatuses))
  }

  const scopedFormIds = [...formToCampaign.keys()]
  if (scopedFormIds.length === 0) return metricsMap

  const rows = await db
    .select({
      formId: leads.formId,
      status: leads.status,
      total: sql<number>`count(*)::int`,
      unassigned: sql<number>`count(*) filter (where ${leads.assignee} is null)::int`,
      aged: sql<number>`count(*) filter (where (
        ${leads.status} = 'new' and ${leads.createdAt} < NOW() - (
          COALESCE(
            (SELECT cs.new_lead_deadline_hours FROM campaign_settings cs WHERE cs.campaign_id = "leads"."campaign_id"),
            ${NEW_LEAD_SLA_HOURS}
          ) * INTERVAL '1 hour'
        )
      ) or (
        ${leads.status} = 'contacted' and ${leads.updatedAt} < NOW() - (
          COALESCE(
            (SELECT cs.contacted_lead_deadline_hours FROM campaign_settings cs WHERE cs.campaign_id = "leads"."campaign_id"),
            ${CONTACTED_LEAD_SLA_HOURS}
          ) * INTERVAL '1 hour'
        )
      ))::int`,
    })
    .from(leads)
    .where(and(inArray(leads.formId, scopedFormIds), ne(leads.status, 'archived')))
    .groupBy(leads.formId, leads.status)

  for (const row of rows) {
    const cid = formToCampaign.get(row.formId)
    if (!cid) continue
    const bucket = metricsMap.get(cid)
    if (!bucket) continue
    bucket.totalLeads += row.total
    bucket.unassignedLeads += row.unassigned
    bucket.agedLeads += row.aged
    if (conversionSets.get(cid)?.has(row.status)) {
      bucket.convertedLeads += row.total
    }
  }

  for (const bucket of metricsMap.values()) {
    bucket.conversionRate =
      bucket.totalLeads > 0
        ? Math.round((bucket.convertedLeads / bucket.totalLeads) * 1000) / 10
        : 0
  }

  return metricsMap
}

function toApiCampaign(
  campaign: NonNullable<Awaited<ReturnType<typeof resolveCampaignConfig>>>,
  metrics: CampaignMetrics = EMPTY_METRICS,
) {
  return {
    id: campaign.id,
    name: campaign.name,
    shortName: campaign.shortName,
    description: campaign.description,
    landingPath: campaign.landingPath,
    utmCampaign: campaign.utmCampaign,
    forms: campaign.forms,
    agents: campaign.agents,
    agentOptions: agentOptions(campaign.agents),
    conversionStatuses: campaign.conversionStatuses,
    sourceLabels: campaign.sourceLabels,
    whatsappNumber: campaign.whatsappNumber ?? null,
    whatsappConfigured: Boolean(campaign.whatsappNumber),
    whatsappUrl: campaignWhatsAppUrl(campaign.whatsappNumber, campaign.shortName),
    newLeadDeadlineHours: campaign.newLeadDeadlineHours,
    contactedLeadDeadlineHours: campaign.contactedLeadDeadlineHours,
    metrics,
  }
}

export const listCampaignConfigs = authedContext.handler(async ({ context }) => {
  const campaigns = await listResolvedCampaigns()
  const metricsByCampaign = await computeMetricsByCampaign(context.user.id, campaigns)
  return campaigns.map((campaign) => toApiCampaign(campaign, metricsByCampaign.get(campaign.id)))
})

const createCampaignSchema = z.object({
  name: z.string().trim().min(2, 'Nom trop court').max(120),
  shortName: z.string().trim().max(40).optional(),
  description: z.string().trim().max(240).optional(),
})

export const createCampaign = authedContext
  .input(createCampaignSchema)
  .handler(async ({ context, input }) => {
    const shortName = input.shortName || input.name.slice(0, 40)
    const id = uniqueCampaignId(slugifyCampaignId(shortName))
    await db.insert(campaignsTable).values({
      id,
      name: input.name,
      shortName,
      description: input.description ?? '',
      utmCampaign: id,
      createdBy: context.user.id,
    })
    await ensureStoredCampaigns(true)
    const campaign = await resolveCampaignConfig(id)
    if (!campaign) throw new ORPCError('INTERNAL_SERVER_ERROR', { message: 'Création impossible' })
    return toApiCampaign(campaign)
  })

export const getCampaignConfig = authedContext
  .input(z.object({ id: z.string() }))
  .handler(async ({ context, input }) => {
    const campaign = await resolveCampaignConfig(input.id)
    if (!campaign) {
      throw new ORPCError('NOT_FOUND', { message: 'Campaign not found' })
    }
    const metricsByCampaign = await computeMetricsByCampaign(context.user.id, [campaign])
    return toApiCampaign(campaign, metricsByCampaign.get(campaign.id))
  })

export const getCampaignSettings = authedContext
  .input(z.object({ campaignId: z.string() }))
  .handler(async ({ input }) => {
    const base = getCampaignById(input.campaignId)
    if (!base) throw new ORPCError('NOT_FOUND', { message: 'Campaign not found' })

    const resolved = await resolveCampaignConfig(input.campaignId)
    const stored = await getStoredCampaignSettings(input.campaignId)
    const deadlines = resolveLeadDeadlines(stored)

    return {
      campaignId: input.campaignId,
      campaignName: base.name,
      agents: resolved?.agents ?? [],
      whatsappNumber: resolved?.whatsappNumber ?? '',
      newLeadDeadlineHours: deadlines.newLeadHours,
      contactedLeadDeadlineHours: deadlines.contactedLeadHours,
      updatedAt: stored?.updatedAt ?? null,
      hasCustomSettings: Boolean(stored),
    }
  })

export const updateCampaignSettings = authedContext
  .input(settingsInputSchema)
  .handler(async ({ context, input }) => {
    const base = getCampaignById(input.campaignId)
    if (!base) throw new ORPCError('NOT_FOUND', { message: 'Campaign not found' })

    const agents =
      input.agents.length > 0
        ? input.agents.map((a) => ({
            id: a.id.trim() || normalizeAgentsFromLabels([a.label])[0]!.id,
            label: a.label.trim(),
          }))
        : normalizeAgentsFromLabels([])

    const stored = await getStoredCampaignSettings(input.campaignId)
    const currentDeadlines = resolveLeadDeadlines(stored)

    const campaign = await saveCampaignSettings({
      campaignId: input.campaignId,
      agents,
      whatsappNumber: input.whatsappNumber ?? null,
      newLeadDeadlineHours: input.newLeadDeadlineHours ?? currentDeadlines.newLeadHours,
      contactedLeadDeadlineHours:
        input.contactedLeadDeadlineHours ?? currentDeadlines.contactedLeadHours,
      updatedBy: context.user.id,
    })

    if (!campaign) throw new ORPCError('INTERNAL_SERVER_ERROR', { message: 'Save failed' })
    return toApiCampaign(campaign)
  })

/** Public contact info for landing pages & forms (no auth). */
export const getPublicContact = publicContext
  .input(z.object({ campaignId: z.string() }))
  .handler(async ({ input }) => {
    const campaign = await resolveCampaignConfig(input.campaignId)
    if (!campaign) {
      throw new ORPCError('NOT_FOUND', { message: 'Campaign not found' })
    }

    return {
      campaignId: campaign.id,
      whatsappNumber: campaign.whatsappNumber ?? null,
      whatsappUrl: campaignWhatsAppUrl(campaign.whatsappNumber, campaign.shortName),
    }
  })

export const listCampaignIds = authedContext.handler(async () => {
  return listCampaigns().map((c) => ({
    id: c.id,
    name: c.name,
    shortName: c.shortName,
  }))
})
