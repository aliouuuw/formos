import { createFileRoute } from '@tanstack/react-router'

import { IpoTptgLanding } from '#/components/ipo/ipo-tptg-landing'
import { TPTG_IPO } from '#/lib/ipo-tptg'

export const Route = createFileRoute('/')({
  component: IpoTptgLanding,
  head: () => ({
    meta: [
      { title: `APE TPTG Trésor Public du Togo · Everest Finance` },
      {
        name: 'description',
        content: `Obligations ${TPTG_IPO.emission1Label} et ${TPTG_IPO.emission2Label}. Souscription du ${TPTG_IPO.subscriptionStart} au ${TPTG_IPO.subscriptionEnd} à ${TPTG_IPO.bondPriceFcfa.toLocaleString('fr-FR')} FCFA l'obligation avec EVEREST Finance.`,
      },
      { name: 'theme-color', content: '#012d2a' },
    ],
  }),
})