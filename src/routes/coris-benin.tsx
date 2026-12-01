import { createFileRoute } from '@tanstack/react-router'

import { IpoCorisBeninLanding } from '#/components/ipo/ipo-coris-benin-landing'
import { BENIN_IPO } from '#/lib/ipo-benin'

export const Route = createFileRoute('/coris-benin')({
  component: IpoCorisBeninLanding,
  head: () => ({
    meta: [
      { title: `IPO Coris Bank Bénin · Everest Finance` },
      {
        name: 'description',
        content: `Devenez actionnaire de ${BENIN_IPO.bankName} à ${BENIN_IPO.sharePriceFcfa.toLocaleString('fr-FR')} FCFA par action. Souscription du 7 au ${BENIN_IPO.subscriptionEnd} avec EVEREST Finance.`,
      },
      { name: 'theme-color', content: '#012d2a' },
    ],
  }),
})
