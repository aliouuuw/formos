import { describe, expect, it } from 'vitest'

import { registerCampaigns, slugifyCampaignId, uniqueCampaignId } from '#/lib/campaigns'
import { corisBankIpoCampaign } from '#/lib/campaigns/coris-bank-ipo'

describe('campaign ids', () => {
  it('slugifies accents and punctuation', () => {
    expect(slugifyCampaignId('IPO Coris Bank Bénin – 2027!')).toBe('ipo-coris-bank-benin-2027')
    expect(slugifyCampaignId('   ')).toBe('campagne')
  })

  it('never reuses a code or registered campaign id', () => {
    expect(uniqueCampaignId(corisBankIpoCampaign.id)).toBe(`${corisBankIpoCampaign.id}-2`)
    registerCampaigns([{ ...corisBankIpoCampaign, id: `${corisBankIpoCampaign.id}-2` }])
    expect(uniqueCampaignId(corisBankIpoCampaign.id)).toBe(`${corisBankIpoCampaign.id}-3`)
    expect(uniqueCampaignId('orabank-togo')).toBe('orabank-togo')
  })
})
