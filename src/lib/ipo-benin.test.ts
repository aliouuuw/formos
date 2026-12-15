import { describe, expect, it } from 'vitest'

import { getCampaignByFormSlug } from '#/lib/campaigns'
import { BENIN_IPO, createBeninCallbackFormDefinition, joinPhone } from '#/lib/ipo-benin'
import { validateSubmissionAnswers } from '#/lib/validate-answers'

describe('Bénin IPO', () => {
  it('joins the country code unless the number already has one', () => {
    expect(joinPhone('+229', '97 00 00 00')).toBe('+229 97 00 00 00')
    expect(joinPhone('+221', '+33 6 12 34 56 78')).toBe('+33 6 12 34 56 78')
    expect(joinPhone('+221', '  ')).toBe('')
  })

  it('accepts a minimal callback request and routes it to the Bénin campaign', () => {
    const definition = createBeninCallbackFormDefinition()
    const [name, phone, , account] = definition.pages[0]!.fields
    const result = validateSubmissionAnswers(definition, {
      [name!.id]: 'Awa Diop',
      [phone!.id]: joinPhone('+229', '97 00 00 00'),
      [account!.id]: account!.options![0],
    })
    expect(result.ok).toBe(true)
    expect(getCampaignByFormSlug(BENIN_IPO.formSlug)?.landingPath).toBe('/coris-benin')
  })
})
