import { useQuery } from '@tanstack/react-query'
import { ArrowRight, FileText, Landmark, Layers, Plus, Shield, UserRound } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { EverestLogo, FloatingWhatsAppButton } from '#/components/ipo/ipo-bridge-bank-landing'
import { buttonVariants } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '#/components/ui/select'
import { useCampaignContact } from '#/hooks/use-campaign-contact'
import { trackCampaignEvent } from '#/lib/campaign-analytics'
import { CORIS_BANK_BENIN_IPO_CAMPAIGN_ID } from '#/lib/campaigns'
import {
  BENIN_ACCOUNT_OPTIONS,
  BENIN_AMOUNT_OPTIONS,
  BENIN_CONSENT_LABEL,
  BENIN_FIELD_IDS,
  BENIN_IPO,
  PHONE_COUNTRY_CODES,
  getBeninBanner,
  getBeninIpoPhase,
  joinPhone,
} from '#/lib/ipo-benin'
import { getSessionId, rotateSessionId } from '#/lib/session-id'
import { cn } from '#/lib/utils'
import { client, orpc } from '#/orpc/client'

const fcfa = (n: number) => new Intl.NumberFormat('fr-FR').format(n)

const STEPS = [
  { title: 'Échangez avec un conseiller', body: 'Faites le point sur votre compte et les modalités.' },
  { title: 'Préparez votre dossier', body: 'Réunissez les pièces et provisionnez votre ordre.' },
  { title: 'Transmettez votre ordre', body: "Selon les modalités et le calendrier de l'opération." },
] as const

const FAQ = [
  {
    q: "J'ai déjà un compte-titres : que faire ?",
    a: "Indiquez-le dans le formulaire. Si votre compte est chez EVEREST Finance, votre conseiller prépare l'ordre avec vous. S'il est dans une autre SGI, il vous explique les options.",
  },
  {
    q: "Puis-je participer depuis l'étranger ?",
    a: "Oui. L'offre est ouverte aux personnes physiques et morales, résidentes ou non dans la zone UMOA. Il faut un compte-titres auprès d'un membre du syndicat de placement.",
  },
  {
    q: 'Y a-t-il un montant minimum ?',
    a: "Non, il n'y a pas de montant minimum. L'action coûte 4 700 FCFA.",
  },
  {
    q: 'Quels frais et documents prévoir ?',
    a: "Votre conseiller vous indique les frais et les pièces à fournir selon votre situation. Le règlement se fait en espèces, par chèque ou par virement, au moment de l'ordre.",
  },
] as const

const TRUST = [
  { icon: UserRound, label: 'Accompagnement personnalisé' },
  { icon: Landmark, label: 'EVEREST Finance, SGI agréée AMF-UMOA' },
  { icon: Layers, label: 'Parcours adapté à votre situation' },
] as const

type Answers = { name: string; code: string; phone: string; email: string; account: string; amount: string }

function CallbackForm({
  formId,
  whatsappHref,
  onWhatsApp,
}: {
  formId: string | undefined
  whatsappHref: string | undefined
  onWhatsApp: () => void
}) {
  const [values, setValues] = useState<Answers>({
    name: '',
    code: PHONE_COUNTRY_CODES[0].code,
    phone: '',
    email: '',
    account: '',
    amount: '',
  })
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState<string | null>(null)
  const [honeypot, setHoneypot] = useState('')
  const [consent, setConsent] = useState(false)
  const startedRef = useRef(false)

  useEffect(() => {
    if (!formId) return
    void client.analytics.track({ formId, sessionId: getSessionId(), eventType: 'form_viewed' })
  }, [formId])

  const set = (key: keyof Answers) => (value: string) => setValues((prev) => ({ ...prev, [key]: value }))

  const onStart = () => {
    if (startedRef.current || !formId) return
    startedRef.current = true
    void client.analytics.track({ formId, sessionId: getSessionId(), eventType: 'form_started' })
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault()
    onStart()
    if (!values.name.trim()) return setError('Prénom et nom: champ obligatoire')
    if (!values.phone.trim()) return setError('Téléphone: champ obligatoire')
    if (!values.account) return setError('Votre compte-titres: champ obligatoire')
    if (!consent) return setError('Cochez la case des CGU pour envoyer votre demande.')
    setError(null)
    setLoading(true)
    try {
      const params = new URLSearchParams(window.location.search)
      const sessionId = getSessionId()
      const answers: Record<string, string> = {
        [BENIN_FIELD_IDS.name]: values.name.trim(),
        [BENIN_FIELD_IDS.phone]: joinPhone(values.code, values.phone),
        [BENIN_FIELD_IDS.account]: values.account,
        [BENIN_FIELD_IDS.consent]: 'true',
      }
      if (values.email.trim()) answers[BENIN_FIELD_IDS.email] = values.email.trim()
      if (values.amount) answers[BENIN_FIELD_IDS.amount] = values.amount
      const result = await client.submissions.submit({
        slug: BENIN_IPO.formSlug,
        sessionId,
        answers,
        honeypot: honeypot || undefined,
        metadata: {
          utmSource: params.get('utm_source') ?? 'landing-benin',
          utmMedium: params.get('utm_medium') ?? 'web',
          utmCampaign: params.get('utm_campaign') ?? BENIN_IPO.utmCampaign,
          referrer: document.referrer || undefined,
          userAgent: navigator.userAgent,
        },
      })
      rotateSessionId()
      if (formId) {
        void client.analytics.track({ formId, sessionId, eventType: 'form_completed' }).catch(() => {})
      }
      setDone(result.thankYouMessage)
    } catch (e) {
      setError(e instanceof Error ? e.message : "Échec de l'envoi. Réessayez ou écrivez-nous sur WhatsApp.")
    } finally {
      setLoading(false)
    }
  }

  if (done) {
    return (
      <div className="space-y-4 py-6 text-center" role="status">
        <p className="text-2xl font-bold tracking-[-0.02em] text-everest-green">Demande bien reçue</p>
        <p className="mx-auto max-w-sm text-sm leading-6 text-text-secondary">{done}</p>
        {whatsappHref ? (
          <a
            data-ui="button"
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={onWhatsApp}
            className={cn(buttonVariants({ variant: 'outline', size: 'sm' }))}
          >
            Écrire sur WhatsApp
          </a>
        ) : null}
      </div>
    )
  }

  const label = 'text-[13px] font-semibold normal-case tracking-normal text-everest-green'

  return (
    <form onSubmit={onSubmit} onFocus={onStart} noValidate className="space-y-4">
      <div aria-hidden="true" className="absolute -left-[9999px] top-0 h-0 w-0 overflow-hidden">
        <label htmlFor="benin-website">Ne pas remplir</label>
        <input
          id="benin-website"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={BENIN_FIELD_IDS.name} className={label}>
          Prénom et nom *
        </Label>
        <Input
          id={BENIN_FIELD_IDS.name}
          autoComplete="name"
          required
          value={values.name}
          onChange={(e) => set('name')(e.target.value)}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={BENIN_FIELD_IDS.phone} className={label}>
          Téléphone *
        </Label>
        <div className="flex gap-2">
          <Select value={values.code} onValueChange={set('code')}>
            <SelectTrigger aria-label="Indicatif pays" className="w-[6rem] shrink-0">
              {/* Closed trigger shows the code only; the list adds the country. */}
              <SelectValue>{values.code}</SelectValue>
            </SelectTrigger>
            <SelectContent position="popper" className="min-w-[15rem]">
              {PHONE_COUNTRY_CODES.map((c) => (
                <SelectItem key={c.code} value={c.code}>
                  <span className="w-11 font-semibold tabular-nums">{c.code}</span>
                  <span className="text-text-secondary">{c.label}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            id={BENIN_FIELD_IDS.phone}
            type="tel"
            inputMode="tel"
            autoComplete="tel-national"
            required
            value={values.phone}
            onChange={(e) => set('phone')(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={BENIN_FIELD_IDS.email} className={label}>
          Email (facultatif)
        </Label>
        <Input
          id={BENIN_FIELD_IDS.email}
          type="email"
          autoComplete="email"
          value={values.email}
          onChange={(e) => set('email')(e.target.value)}
        />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={BENIN_FIELD_IDS.account} className={label}>
          Votre compte-titres *
        </Label>
        <Select value={values.account} onValueChange={set('account')}>
          <SelectTrigger id={BENIN_FIELD_IDS.account}>
            <SelectValue placeholder="Sélectionnez votre situation" />
          </SelectTrigger>
          <SelectContent position="popper" className="w-[var(--radix-select-trigger-width)]">
            {BENIN_ACCOUNT_OPTIONS.map((o) => (
              <SelectItem key={o} value={o}>
                {o}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={BENIN_FIELD_IDS.amount} className={label}>
          Montant envisagé (facultatif)
        </Label>
        <Select value={values.amount} onValueChange={set('amount')}>
          <SelectTrigger id={BENIN_FIELD_IDS.amount}>
            <SelectValue placeholder="À préciser avec mon conseiller" />
          </SelectTrigger>
          <SelectContent position="popper" className="w-[var(--radix-select-trigger-width)]">
            {BENIN_AMOUNT_OPTIONS.map((o) => (
              <SelectItem key={o} value={o}>
                {o}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-start gap-3">
        <input
          type="checkbox"
          id={BENIN_FIELD_IDS.consent}
          required
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5 size-4 shrink-0 accent-everest-green"
        />
        <div className="text-xs leading-5 text-text-secondary">
          <label htmlFor={BENIN_FIELD_IDS.consent}>{BENIN_CONSENT_LABEL}</label>{' '}
          {/* New tab so the half-filled form is not lost. */}
          <a href="/cgu" target="_blank" rel="noopener" className="font-semibold underline">
            Lire les CGU
          </a>
        </div>
      </div>

      {error ? (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={loading}
        className={cn(buttonVariants({ variant: 'default', size: 'lg' }), 'w-full rounded-lg')}
      >
        {loading ? 'Envoi…' : 'Être rappelé(e) par un conseiller'}
        <ArrowRight className="size-4" aria-hidden />
      </button>
      <p className="text-center text-xs italic text-text-secondary">
        Cette demande ne constitue pas un ordre de souscription.
      </p>
    </form>
  )
}

export function IpoCorisBeninLanding() {
  const phase = getBeninIpoPhase()
  const { data: contact } = useCampaignContact(CORIS_BANK_BENIN_IPO_CAMPAIGN_ID)
  const whatsappHref = contact?.whatsappUrl ?? undefined
  const formQuery = useQuery(orpc.forms.getBySlug.queryOptions({ input: { slug: BENIN_IPO.formSlug } }))
  const formId = formQuery.data?.id

  const track = (event: 'whatsapp_click' | 'guide_download', placement: string) =>
    trackCampaignEvent(formId, event, { placement, campaignId: CORIS_BANK_BENIN_IPO_CAMPAIGN_ID })

  const goToForm = () => {
    document.getElementById('souscrire')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    window.setTimeout(() => document.getElementById(BENIN_FIELD_IDS.name)?.focus({ preventScroll: true }), 400)
  }

  const noteLink = (placement: string) => ({
    href: BENIN_IPO.notePdfPath,
    target: '_blank',
    rel: 'noopener noreferrer',
    onClick: () => track('guide_download', placement),
  })

  return (
    <div className="min-h-dvh bg-white text-night">
      <p role="status" className="bg-everest-green px-4 py-2 text-center text-sm text-white">
        {getBeninBanner(phase)}
      </p>

      <header className="border-b border-everest-green/10 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <EverestLogo className="h-12 sm:h-14" />
          <nav aria-label="Navigation" className="flex items-center gap-5 text-sm font-medium text-everest-green">
            <a href="#operation" data-ui="button" className="hidden hover:text-gold-cta sm:inline">
              L&apos;opération
            </a>
            <a href="#faq" data-ui="button" className="hidden hover:text-gold-cta sm:inline">
              Questions fréquentes
            </a>
            <a
              data-ui="button"
              href={whatsappHref ?? '#souscrire'}
              target={whatsappHref ? '_blank' : undefined}
              rel={whatsappHref ? 'noopener noreferrer' : undefined}
              onClick={() => whatsappHref && track('whatsapp_click', 'header')}
              className="rounded-lg border border-everest-green px-3 py-2 transition-colors hover:bg-everest-green hover:text-white"
            >
              Contacter un conseiller
            </a>
          </nav>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden bg-everest-green text-white">
          <img
            src="/campaign/ipo-coris-benin-cover.webp"
            alt=""
            className="absolute inset-0 h-full w-full object-cover object-[50%_30%] opacity-45 lg:w-[66%] lg:[mask-image:linear-gradient(to_right,#000_55%,transparent)]"
          />
          <div className="absolute inset-0 bg-linear-to-b from-everest-green/70 via-everest-green/55 to-everest-green lg:bg-linear-to-r lg:from-everest-green/80 lg:via-everest-green/50 lg:to-everest-green" />

          <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_26rem] lg:items-center lg:py-16">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.08em] text-gold">IPO Coris Bank Bénin</p>
              <h1 className="mt-3 text-[clamp(2.2rem,5vw,3.4rem)] font-bold leading-[1.05] tracking-[-0.03em] text-white">
                Devenez actionnaire de Coris Bank <span className="text-gold">Bénin</span>
              </h1>
              <p className="mt-5 max-w-md text-lg leading-7 text-white/90">
                Préparez votre souscription avec l&apos;accompagnement d&apos;EVEREST Finance.
              </p>
              <p className="mt-3 text-sm text-white/80">Membre du syndicat de placement</p>

              <dl className="mt-10 grid max-w-lg grid-cols-3 divide-x divide-white/25">
                <div className="pr-4">
                  <dd className="text-lg font-bold sm:text-2xl">{fcfa(BENIN_IPO.sharePriceFcfa)} FCFA</dd>
                  <dt className="mt-1 text-xs text-white/80 sm:text-sm">Prix par action</dt>
                </div>
                <div className="px-4">
                  <dd className="text-lg font-bold sm:text-2xl">7 au 11 déc.</dd>
                  <dt className="mt-1 text-xs text-white/80 sm:text-sm">Souscription 2026</dt>
                </div>
                <div className="pl-4">
                  <dd className="text-lg font-bold sm:text-2xl">{BENIN_IPO.listingExpected}</dd>
                  <dt className="mt-1 text-xs text-white/80 sm:text-sm">Première cotation prévue</dt>
                </div>
              </dl>

              <a
                data-ui="button"
                {...noteLink('hero')}
                className="mt-8 inline-flex items-center gap-2 text-sm text-white underline underline-offset-4 hover:text-gold"
              >
                <FileText className="size-4 text-gold" aria-hidden />
                Consulter les informations de l&apos;opération
              </a>
            </div>

            <div
              id="souscrire"
              className="relative scroll-mt-6 rounded-2xl bg-white p-5 text-night shadow-[0_6px_18px_rgba(0,20,18,0.18)] sm:p-6"
            >
              <h2 className="text-2xl font-bold tracking-[-0.02em] text-everest-green">Préparer ma souscription</h2>
              <p className="mt-1 mb-5 text-sm leading-6 text-text-secondary">
                Laissez vos coordonnées. Un conseiller vous accompagne dans les prochaines étapes.
              </p>
              <CallbackForm
                formId={formId}
                whatsappHref={whatsappHref}
                onWhatsApp={() => track('whatsapp_click', 'form-success')}
              />
            </div>
          </div>
        </section>

        <section className="bg-(--summit-ivory)">
          <ul className="mx-auto grid max-w-6xl gap-4 px-4 py-6 sm:grid-cols-3 sm:divide-x sm:divide-everest-green/10 sm:px-6">
            {TRUST.map(({ icon: Icon, label }) => (
              <li key={label} className="flex items-center justify-center gap-3 text-sm font-medium text-everest-green">
                <Icon className="size-7 shrink-0 text-gold-cta" strokeWidth={1.5} aria-hidden />
                <span className="max-w-[12rem]">{label}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <h2 className="text-[clamp(1.6rem,3.5vw,2.2rem)] font-bold tracking-[-0.02em] text-everest-green">
            Votre souscription, étape par étape
          </h2>
          <ol className="mt-8 grid gap-8 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-everest-green/10">
            {STEPS.map((step, i) => (
              <li key={step.title} className="sm:px-6 sm:first:pl-0">
                <span className="text-3xl font-bold text-gold-cta">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="mt-2 text-lg font-bold text-everest-green">{step.title}</h3>
                <p className="mt-1 text-sm leading-6 text-text-secondary">{step.body}</p>
              </li>
            ))}
          </ol>
          <p className="mt-10 flex flex-col gap-1 rounded-lg border border-everest-green/20 bg-everest-green-05 px-5 py-4 text-sm text-everest-green sm:flex-row sm:items-center sm:gap-4">
            <strong className="text-base">Déjà client EVEREST Finance ?</strong>
            <span>Signalez-le dans le formulaire pour adapter votre accompagnement.</span>
          </p>
        </section>

        <section id="operation" className="scroll-mt-6 bg-(--summit-ivory)">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 sm:px-6 md:grid-cols-2 md:items-center">
            <div>
              <h2 className="text-[clamp(1.6rem,3.5vw,2.2rem)] font-bold tracking-[-0.02em] text-everest-green">
                Comprendre avant d&apos;investir
              </h2>
              <p className="mt-2 text-sm leading-6 text-text-secondary">
                Consultez la documentation officielle et échangez avec votre conseiller.
              </p>
              <a
                data-ui="button"
                {...noteLink('documentation')}
                className="mt-5 inline-flex items-center gap-2 rounded-lg border border-gold-cta px-4 py-2.5 text-sm font-semibold text-gold-cta transition-colors hover:bg-gold-cta hover:text-white"
              >
                <FileText className="size-4" aria-hidden />
                Consulter la documentation
              </a>
            </div>
            <div className="flex gap-4 rounded-xl bg-white p-5">
              <Shield className="mt-0.5 size-6 shrink-0 text-gold-cta" strokeWidth={1.5} aria-hidden />
              <div>
                <h3 className="font-bold text-everest-green">Bon à savoir</h3>
                <p className="mt-1 text-sm leading-6 text-text-secondary">
                  Comme tout placement en actions, la valeur des titres et les dividendes peuvent varier, et la
                  revente peut prendre du temps. Votre conseiller vous aide à évaluer ces points.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section id="faq" className="mx-auto max-w-6xl scroll-mt-6 px-4 py-14 sm:px-6">
          <h2 className="text-[clamp(1.6rem,3.5vw,2.2rem)] font-bold tracking-[-0.02em] text-everest-green">
            Vos questions, simplement
          </h2>
          <div className="mt-6 space-y-3">
            {FAQ.map((item) => (
              <details key={item.q} className="group rounded-lg border border-everest-green/15 bg-white">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 font-semibold text-everest-green [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <Plus className="size-5 shrink-0 transition-transform group-open:rotate-45" aria-hidden />
                </summary>
                <p className="px-5 pb-4 text-sm leading-6 text-text-secondary">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="bg-(--summit-ivory)">
          <div className="mx-auto flex max-w-6xl flex-col items-center justify-center gap-5 px-4 py-10 text-center sm:flex-row sm:gap-10 sm:px-6">
            <p className="text-2xl font-bold tracking-[-0.02em] text-everest-green">
              Un projet de souscription ? Parlons-en.
            </p>
            <button
              type="button"
              onClick={goToForm}
              className={cn(buttonVariants({ variant: 'default', size: 'lg' }), 'rounded-lg')}
            >
              Préparer ma souscription
              <ArrowRight className="size-4" aria-hidden />
            </button>
          </div>
        </section>
      </main>

      <footer className="bg-everest-green text-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 pr-20 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:pr-24">
          <div className="space-y-1">
            <EverestLogo className="h-10" />
            <p className="text-xs text-white/75">
              EVEREST Finance, SGI agréée par l&apos;AMF-UMOA, n° SGI/2016-01. Note d&apos;information visée par
              l&apos;AMF-UMOA (n° {BENIN_IPO.visa}).
            </p>
          </div>
          <div className="flex gap-6">
            <a href="/cgu" data-ui="button" className="text-white hover:text-gold">
              CGU et données personnelles
            </a>
            {whatsappHref ? (
              <a
                data-ui="button"
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => track('whatsapp_click', 'footer')}
                className="text-white hover:text-gold"
              >
                Contact
              </a>
            ) : null}
          </div>
        </div>
      </footer>

      <FloatingWhatsAppButton href={whatsappHref} onTrackClick={() => track('whatsapp_click', 'floating')} />
    </div>
  )
}
