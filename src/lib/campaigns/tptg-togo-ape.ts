import { parseAgentNames } from '#/lib/campaigns/agents'
import {
  DEFAULT_CAMPAIGN_AGENTS,
  DEFAULT_CONTACTED_LEAD_DEADLINE_HOURS,
  DEFAULT_NEW_LEAD_DEADLINE_HOURS,
} from '#/lib/campaigns/settings-types'
import type { CampaignConfig } from '#/lib/campaigns/types'

export const TPTG_TOGO_APE_CAMPAIGN_ID = 'tptg-togo-ape-2026' as const

export const tptgTogoApeCampaign: CampaignConfig = {
  id: TPTG_TOGO_APE_CAMPAIGN_ID,
  name: 'APE Trésor Public du Togo - TPTG',
  shortName: 'TPTG Togo',
  description:
    "Emprunt obligataire du Trésor Public du Togo (TPTG 6,50% et 6,70%): demandes de rappel par un conseiller Everest Finance.",
  landingPath: '/',
  utmCampaign: 'ape-tptg-togo-decembre-2026',
  forms: [{ slug: 'ipo-tptg-togo', intent: 'callback', intentLabel: 'Demande de rappel' }],
  agents: parseAgentNames(undefined, DEFAULT_CAMPAIGN_AGENTS.map((a) => a.label)),
  conversionStatuses: ['souscrit', 'won'],
  sourceLabels: {
    'landing-togo': 'Landing Togo TPTG',
    linkedin: 'LinkedIn',
    whatsapp: 'WhatsApp',
    email: 'Email clients',
    'everest-site': 'Site Everest',
  },
  whatsappNumber: '221770993382',
  newLeadDeadlineHours: DEFAULT_NEW_LEAD_DEADLINE_HOURS,
  contactedLeadDeadlineHours: DEFAULT_CONTACTED_LEAD_DEADLINE_HOURS,
}