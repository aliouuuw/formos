import type { FormDefinition } from '#/lib/form-types'

/** Facts from the teaser / note d'information (visa EE/26-30 et EE/26-31). */
export const TPTG_IPO = {
  issuerName: 'Trésor Public du Togo',
  emission1Label: 'TPTG 6,50% 2026-2031',
  emission2Label: 'TPTG 6,70% 2026-2033',
  totalFcfa: 70_000_000_000,
  bondPriceFcfa: 10_000,
  visa: 'EE/26-30 et EE/26-31',
  visaDate: '04/12/2026',
  subscriptionStart: '10 décembre 2026',
  subscriptionEnd: '31 décembre 2026',
  settlementDate: '05 janvier 2027',
  teaserPdfPath: '/campaign/teaser-ape-togo-tptg-decembre-2026.pdf',
  formSlug: 'ipo-tptg-togo',
  utmCampaign: 'ape-tptg-togo-decembre-2026',
} as const

export const TPTG_FIELD_IDS = {
  name: 'tptg-field-name',
  phone: 'tptg-field-phone',
  email: 'tptg-field-email',
  account: 'tptg-field-account',
  amount: 'tptg-field-amount',
} as const

export const TPTG_ACCOUNT_OPTIONS = [
  'Oui, chez EVEREST Finance',
  'Oui, dans une autre SGI',
  "Non, je n'en ai pas encore",
] as const

export const TPTG_AMOUNT_OPTIONS = [
  'Moins de 500 000 FCFA',
  '500 000 à 2 000 000 FCFA',
  '2 000 000 à 10 000 000 FCFA',
  'Plus de 10 000 000 FCFA',
] as const

/** Synced to the DB by scripts/seed-tptg-form.ts; the landing renders it inline. */
export function createTptgCallbackFormDefinition(): FormDefinition {
  return {
    pages: [
      {
        id: 'tptg-page-callback',
        title: 'Préparer ma souscription',
        fields: [
          { id: TPTG_FIELD_IDS.name, type: 'short_text', label: 'Prénom et nom', required: true, leadRole: 'name' },
          { id: TPTG_FIELD_IDS.phone, type: 'phone', label: 'Téléphone', required: true, leadRole: 'phone' },
          { id: TPTG_FIELD_IDS.email, type: 'email', label: 'Email', required: false, leadRole: 'email' },
          {
            id: TPTG_FIELD_IDS.account,
            type: 'select',
            label: 'Votre compte-titres',
            required: true,
            options: [...TPTG_ACCOUNT_OPTIONS],
            leadRole: 'securities_account',
          },
          {
            id: TPTG_FIELD_IDS.amount,
            type: 'select',
            label: 'Montant envisagé',
            required: false,
            options: [...TPTG_AMOUNT_OPTIONS],
            leadRole: 'amount_range',
          },
        ],
      },
    ],
    theme: {
      primaryColor: '#012d2a',
      thankYouMessage:
        "Un conseiller EVEREST Finance vous rappelle sous 24 h ouvrées pour préparer votre souscription à l'emprunt du Trésor Public du Togo.",
    },
  }
}