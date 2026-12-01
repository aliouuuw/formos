import { describe, expect, it } from 'vitest'

import { getCampaignByFormSlug } from '#/lib/campaigns'
import { BENIN_IPO, createBeninCallbackFormDefinition, getBeninIpoPhase, joinPhone } from '#/lib/ipo-benin'
import { validateSubmissionAnswers } from '#/lib/validate-answers'

describe('Bénin IPO', () => {
  it('opens on 7 Dec and closes after 11 Dec 2026', () => {
    expect(getBeninIpoPhase(new Date('2026-12-06T23:00:00Z'))).toBe('teasing')
    expect(getBeninIpoPhase(new Date('2026-12-07T00:00:00Z'))).toBe('open')
    expect(getBeninIpoPhase(new Date('2026-12-11T22:00:00Z'))).toBe('open')
    expect(getBeninIpoPhase(new Date('2026-12-12T00:00:00Z'))).toBe('closed')
  })

  it('joins the country code unless the number already has one', () => {
    expect(joinPhone('+229', '97 00 00 00')).toBe('+229 97 00 00 00')
    expect(joinPhone('+221', '+33 6 12 34 56 78')).toBe('+33 6 12 34 56 78')
    expect(joinPhone('+221', '  ')).toBe('')
  })

  it('accepts a minimal callback request and routes it to the Bénin campaign', () => {
    const definition = createBeninCallbackFormDefinition()
    const [name, phone, , account] = definition.pages[0]!.fields
    const consent = definition.pages[0]!.fields.at(-1)!
    const answers = {
      [name!.id]: 'Awa Diop',
      [phone!.id]: joinPhone('+229', '97 00 00 00'),
      [account!.id]: account!.options![0],
    }
    expect(validateSubmissionAnswers(definition, { ...answers, [consent.id]: 'true' }).ok).toBe(true)
    expect(validateSubmissionAnswers(definition, { ...answers, [consent.id]: 'false' }).ok).toBe(false)
    expect(validateSubmissionAnswers(definition, answers).ok).toBe(false)
    expect(getCampaignByFormSlug(BENIN_IPO.formSlug)?.landingPath).toBe('/coris-benin')
  })
})
