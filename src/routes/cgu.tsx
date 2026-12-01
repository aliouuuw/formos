import { createFileRoute } from '@tanstack/react-router'

import { EverestLogo } from '#/components/ipo/ipo-bridge-bank-landing'

export const Route = createFileRoute('/cgu')({
  component: CguPage,
  head: () => ({ meta: [{ title: 'CGU et données personnelles · Everest Finance' }] }),
})

const SECTIONS = [
  {
    title: 'Objet',
    body: "Cette page recueille des intentions de souscription. Votre demande permet à un conseiller EVEREST Finance de vous recontacter. Elle ne constitue pas un ordre de souscription et ne vous engage pas à souscrire.",
  },
  {
    title: 'Données collectées',
    body: "Vos prénom et nom, votre numéro de téléphone, votre situation de compte-titres et, si vous les indiquez, votre email et le montant envisagé. Nous enregistrons aussi des données techniques: navigateur, page d'origine, lien de campagne et étapes de remplissage du formulaire.",
  },
  {
    title: 'Utilisation',
    body: "Ces données servent à vous recontacter, à préparer votre souscription et à mesurer l'usage du formulaire.",
  },
  {
    title: 'Accès à vos données',
    body: "En cochant la case du formulaire, vous autorisez les personnes habilitées d'EVEREST Finance à accéder à vos données. Nos prestataires techniques les hébergent, éventuellement hors du Sénégal.",
  },
  {
    title: 'Vos droits',
    body: "Vous pouvez demander l'accès à vos données, leur correction ou leur suppression, vous opposer à leur utilisation et retirer votre accord, conformément à la loi sénégalaise n° 2008-12 sur la protection des données à caractère personnel. Contactez EVEREST Finance au +221 33 822 87 00.",
  },
] as const

function CguPage() {
  return (
    <div className="min-h-dvh bg-white">
      <header className="border-b border-everest-green/10">
        <div className="mx-auto flex max-w-2xl justify-center px-4 py-3">
          <a href="/coris-benin" data-ui="button" aria-label="Retour à l'offre">
            <EverestLogo className="h-12" />
          </a>
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-4 py-12">
        <h1 className="text-3xl font-bold tracking-[-0.02em] text-everest-green">
          Conditions générales d&apos;utilisation et données personnelles
        </h1>
        {SECTIONS.map((section) => (
          <section key={section.title} className="mt-8">
            <h2 className="text-lg font-bold text-everest-green">{section.title}</h2>
            <p className="mt-2 leading-7 text-text-secondary">{section.body}</p>
          </section>
        ))}
        <p className="mt-10">
          <a href="/coris-benin" className="font-semibold">
            Retour à l&apos;offre Coris Bank Bénin
          </a>
        </p>
      </main>
    </div>
  )
}
