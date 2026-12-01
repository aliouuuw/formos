import type { FormDefinition } from '#/lib/form-types'

/** Facts from the note d'information (visa OA/26-06). Dates: cover page and section 6.6. */
export const BENIN_IPO = {
  bankName: 'Coris Bank International Bénin',
  sharePriceFcfa: 4_700,
  staffSharePriceFcfa: 3_760,
  visa: 'OA/26-06',
  subscriptionStartIso: '2026-12-07',
  subscriptionEndIso: '2026-12-11',
  subscriptionStart: '7 décembre 2026',
  subscriptionEnd: '11 décembre 2026',
  // Calendar 6.11 step 16, confirmed by the team (section 6.9.2 gives only an upper bound).
  listingExpected: '15 janv. 2027',
  notePdfPath: '/campaign/note-information-opv-coris-bank-benin.pdf',
  formSlug: 'ipo-coris-benin',
  utmCampaign: 'ipo-coris-benin-decembre-2026',
} as const

export type BeninIpoPhase = 'teasing' | 'open' | 'closed'

function utcDay(iso: string) {
  const [y, m, d] = iso.split('-').map(Number)
  return Date.UTC(y!, m! - 1, d!)
}

export function getBeninIpoPhase(now: Date = new Date()): BeninIpoPhase {
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  if (today < utcDay(BENIN_IPO.subscriptionStartIso)) return 'teasing'
  if (today > utcDay(BENIN_IPO.subscriptionEndIso)) return 'closed'
  return 'open'
}

export function getBeninBanner(phase: BeninIpoPhase = getBeninIpoPhase()) {
  switch (phase) {
    case 'teasing':
      return `Souscription du 7 au ${BENIN_IPO.subscriptionEnd}`
    case 'open':
      return `Souscription ouverte jusqu'au ${BENIN_IPO.subscriptionEnd}, clôture anticipée possible`
    case 'closed':
      return 'La période de souscription est terminée. Un conseiller reste disponible pour le suivi.'
  }
}

export const BENIN_FIELD_IDS = {
  name: 'benin-field-name',
  phone: 'benin-field-phone',
  email: 'benin-field-email',
  account: 'benin-field-account',
  amount: 'benin-field-amount',
  consent: 'benin-field-consent',
} as const

export const BENIN_ACCOUNT_OPTIONS = [
  'Oui, chez EVEREST Finance',
  'Oui, dans une autre SGI',
  "Non, je n'en ai pas encore",
] as const

export const BENIN_AMOUNT_OPTIONS = [
  'Moins de 500 000 FCFA',
  '500 000 à 2 000 000 FCFA',
  '2 000 000 à 10 000 000 FCFA',
  'Plus de 10 000 000 FCFA',
] as const

export const BENIN_CONSENT_LABEL =
  "J'accepte les CGU et j'autorise EVEREST Finance à accéder à mes données pour me recontacter."

/** Stored in the DB by scripts/seed-benin-form.ts; the landing renders it inline. */
export function createBeninCallbackFormDefinition(): FormDefinition {
  return {
    pages: [
      {
        id: 'benin-page-callback',
        title: 'Préparer ma souscription',
        fields: [
          { id: BENIN_FIELD_IDS.name, type: 'short_text', label: 'Prénom et nom', required: true, leadRole: 'name' },
          { id: BENIN_FIELD_IDS.phone, type: 'phone', label: 'Téléphone', required: true, leadRole: 'phone' },
          { id: BENIN_FIELD_IDS.email, type: 'email', label: 'Email', required: false, leadRole: 'email' },
          {
            id: BENIN_FIELD_IDS.account,
            type: 'select',
            label: 'Votre compte-titres',
            required: true,
            options: [...BENIN_ACCOUNT_OPTIONS],
            leadRole: 'securities_account',
          },
          {
            id: BENIN_FIELD_IDS.amount,
            type: 'select',
            label: 'Montant envisagé',
            required: false,
            options: [...BENIN_AMOUNT_OPTIONS],
            leadRole: 'amount_range',
          },
          { id: BENIN_FIELD_IDS.consent, type: 'checkbox', label: BENIN_CONSENT_LABEL, required: true },
        ],
      },
    ],
    theme: {
      primaryColor: '#012d2a',
      thankYouMessage:
        "Un conseiller EVEREST Finance vous rappelle sous 24 h ouvrées pour préparer votre souscription à l'offre Coris Bank International Bénin.",
    },
  }
}

/** Country codes offered next to the phone field: UMOA first, then main diaspora countries. */
export const PHONE_COUNTRY_CODES = [
  { code: '+221', label: 'Sénégal' },
  { code: '+229', label: 'Bénin' },
  { code: '+225', label: "Côte d'Ivoire" },
  { code: '+226', label: 'Burkina Faso' },
  { code: '+223', label: 'Mali' },
  { code: '+227', label: 'Niger' },
  { code: '+228', label: 'Togo' },
  { code: '+245', label: 'Guinée-Bissau' },
  { code: '+33', label: 'France' },
  { code: '+1', label: 'États-Unis / Canada' },
] as const

/** Joins the chosen code and the typed number; a number typed with its own + code wins. */
export function joinPhone(code: string, number: string) {
  const trimmed = number.trim()
  if (!trimmed) return ''
  if (trimmed.startsWith('+') || trimmed.startsWith('00')) return trimmed
  return `${code} ${trimmed}`
}
