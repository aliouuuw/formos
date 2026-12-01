import { parseAgentNames } from '#/lib/campaigns/agents'
import {
  DEFAULT_CAMPAIGN_AGENTS,
  DEFAULT_CONTACTED_LEAD_DEADLINE_HOURS,
  DEFAULT_NEW_LEAD_DEADLINE_HOURS,
} from '#/lib/campaigns/settings-types'
import type { CampaignConfig } from '#/lib/campaigns/types'

export const CORIS_BANK_BENIN_IPO_CAMPAIGN_ID = 'coris-bank-benin-ipo' as const

export const corisBankBeninIpoCampaign: CampaignConfig = {
  id: CORIS_BANK_BENIN_IPO_CAMPAIGN_ID,
  name: 'IPO Coris Bank International Bénin',
  shortName: 'IPO Coris Bank Bénin',
  description: 'Offre publique de vente via Everest Finance: demandes de rappel par un conseiller.',
  landingPath: '/coris-benin',
  utmCampaign: 'ipo-coris-benin-decembre-2026',
  forms: [{ slug: 'ipo-coris-benin', intent: 'callback', intentLabel: 'Demande de rappel' }],
  agents: parseAgentNames(undefined, DEFAULT_CAMPAIGN_AGENTS.map((a) => a.label)),
  conversionStatuses: ['souscrit', 'won'],
  sourceLabels: {
    'landing-benin': 'Landing Bénin',
    linkedin: 'LinkedIn',
    whatsapp: 'WhatsApp',
    email: 'Email clients',
    'everest-site': 'Site Everest',
  },
  // Same Everest desk number as the other campaigns; override in Paramètres.
  whatsappNumber: '221770993382',
  newLeadDeadlineHours: DEFAULT_NEW_LEAD_DEADLINE_HOURS,
  contactedLeadDeadlineHours: DEFAULT_CONTACTED_LEAD_DEADLINE_HOURS,
}
