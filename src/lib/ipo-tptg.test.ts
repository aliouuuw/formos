import { describe, expect, it } from 'vitest'

import { getCampaignByFormSlug } from '#/lib/campaigns'
import { createTptgCallbackFormDefinition, TPTG_IPO } from '#/lib/ipo-tptg'
import { validateSubmissionAnswers } from '#/lib/validate-answers'
import { joinPhone } from '#/lib/ipo-benin'

describe('TPTG Togo APE', () => {
  it('accepts a minimal callback and routes to the Togo campaign', () => {
    const definition = createTptgCallbackFormDefinition()
    const [name, phone, , account] = definition.pages[0]!.fields
    const result = validateSubmissionAnswers(definition, {
      [name!.id]: 'Kofi Mensah',
      [phone!.id]: joinPhone('+228', '90 00 00 00'),
      [account!.id]: account!.options![0],
    })
    expect(result.ok).toBe(true)
    expect(getCampaignByFormSlug(TPTG_IPO.formSlug)?.landingPath).toBe('/')
  })
})