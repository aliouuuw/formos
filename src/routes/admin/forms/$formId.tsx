import { Link, createFileRoute, useBlocker, useNavigate } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Archive, ArrowUpRight, FileSpreadsheet, MoreHorizontal, RotateCcw, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'

import { AdminSelect } from '#/components/admin/admin-select'
import { FormBuilder } from '#/components/form-builder'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '#/components/ui/alert-dialog'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu'
import { Label } from '#/components/ui/label'
import { Panel, PanelBody } from '#/components/ui/panel'
import { Textarea } from '#/components/ui/textarea'
import { formatAnalyticsEvent } from '#/lib/analytics-labels'
import { getCampaignByFormSlug, getCampaignById, resolveFormCampaignId } from '#/lib/campaigns'
import { FORM_STATUS_LABELS, FORM_STATUS_VARIANTS } from '#/lib/form-status'
import { formDefinitionSchema, slugify, type FormDefinition, type FormStatus } from '#/lib/form-types'
import {
  describeSlugRedirectTtl,
  getClientSlugRedirectTtlDays,
} from '#/lib/slug-redirect-config.shared'
import { cn } from '#/lib/utils'
import { orpc } from '#/orpc/client'

type Tab = 'build' | 'results'

type FormEditorSearch = {
  tab?: Tab
}

export const Route = createFileRoute('/admin/forms/$formId')({
  validateSearch: (search: Record<string, unknown>): FormEditorSearch => ({
    tab: search.tab === 'results' ? 'results' : undefined,
  }),
  component: FormEditorPage,
})

function FormEditorPage() {
  const { formId } = Route.useParams()
  const urlSearch = Route.useSearch()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const formQuery = useQuery(orpc.forms.getById.queryOptions({ input: { id: formId } }))
  const campaignsQuery = useQuery(orpc.campaigns.list.queryOptions({ input: undefined }))
  const statsQuery = useQuery(orpc.forms.stats.queryOptions({ input: { id: formId } }))
  const analyticsQuery = useQuery(orpc.analytics.getByForm.queryOptions({ input: { formId } }))

  const [lifecycleAction, setLifecycleAction] = useState<'archive' | 'restore' | 'delete' | null>(
    null,
  )
  const [forceDelete, setForceDelete] = useState(false)

  const tab: Tab = urlSearch.tab === 'results' ? 'results' : 'build'
  const setTab = (next: Tab) => {
    void navigate({
      to: '/admin/forms/$formId',
      params: { formId },
      search: next === 'results' ? { tab: 'results' } : {},
      replace: true,
    })
  }

  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [definition, setDefinition] = useState<FormDefinition | null>(null)
  const [definitionJson, setDefinitionJson] = useState('')
  const [jsonError, setJsonError] = useState<string | null>(null)
  const [mode, setMode] = useState<'builder' | 'json'>('builder')
  const [dirty, setDirty] = useState(false)
  const dirtyRef = useRef(false)
  const savedSlugRef = useRef('')

  function markDirty() {
    dirtyRef.current = true
    setDirty(true)
  }

  useEffect(() => {
    if (formQuery.data) {
      setTitle(formQuery.data.title)
      setSlug(formQuery.data.slug)
      setDefinition(formQuery.data.definition)
      setDefinitionJson(JSON.stringify(formQuery.data.definition, null, 2))
      savedSlugRef.current = formQuery.data.slug
      dirtyRef.current = false
      setDirty(false)
    }
  }, [formQuery.data])

  useBlocker({
    shouldBlockFn: () => {
      if (!dirtyRef.current) return false
      return !window.confirm('Vous avez des modifications non enregistrées. Quitter sans enregistrer ?')
    },
    enableBeforeUnload: () => dirtyRef.current,
  })

  function switchMode(next: 'builder' | 'json') {
    if (next === mode) return
    if (next === 'json') {
      if (definition) setDefinitionJson(JSON.stringify(definition, null, 2))
      setMode('json')
    } else {
      try {
        const parsed = formDefinitionSchema.parse(JSON.parse(definitionJson))
        setDefinition(parsed)
        setJsonError(null)
        setMode('builder')
      } catch {
        setJsonError('Corrigez le JSON avant de revenir à l’éditeur.')
        toast.error('JSON invalide. Corrigez-le avant de revenir à l’éditeur.')
      }
    }
  }

  const updateMutation = useMutation(
    orpc.forms.update.mutationOptions({
      onSuccess: async (updated) => {
        await queryClient.invalidateQueries({ queryKey: orpc.forms.getById.key({ input: { id: formId } }) })
        await queryClient.invalidateQueries({ queryKey: orpc.forms.list.key() })
        setSlug(updated.slug)
        savedSlugRef.current = updated.slug
        dirtyRef.current = false
        setDirty(false)
        toast.success('Modifications enregistrées')
      },
      onError: (err) => {
        toast.error(err instanceof Error ? err.message : 'Enregistrement impossible')
      },
    }),
  )

  const assignCampaignMutation = useMutation(
    orpc.forms.update.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: orpc.forms.getById.key({ input: { id: formId } }) })
        await queryClient.invalidateQueries({ queryKey: orpc.forms.list.key() })
        toast.success('Campagne mise à jour')
      },
      onError: (err) => {
        toast.error(err instanceof Error ? err.message : 'Campagne impossible à changer')
      },
    }),
  )

  const publishMutation = useMutation(
    orpc.forms.publish.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: orpc.forms.getById.key({ input: { id: formId } }) })
        await queryClient.invalidateQueries({ queryKey: orpc.forms.list.key() })
        toast.success('Formulaire publié')
      },
      onError: (err) => {
        toast.error(err instanceof Error ? err.message : 'Publication impossible')
      },
    }),
  )

  const archiveMutation = useMutation(
    orpc.forms.archive.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: orpc.forms.getById.key({ input: { id: formId } }) })
        await queryClient.invalidateQueries({ queryKey: orpc.forms.list.key() })
        setLifecycleAction(null)
        toast.success('Formulaire archivé')
      },
      onError: (err) => {
        toast.error(err instanceof Error ? err.message : 'Archivage impossible')
      },
    }),
  )

  const restoreMutation = useMutation(
    orpc.forms.restore.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: orpc.forms.getById.key({ input: { id: formId } }) })
        await queryClient.invalidateQueries({ queryKey: orpc.forms.list.key() })
        setLifecycleAction(null)
        toast.success('Formulaire restauré')
      },
      onError: (err) => {
        toast.error(err instanceof Error ? err.message : 'Restauration impossible')
      },
    }),
  )

  const deleteMutation = useMutation(
    orpc.forms.delete.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: orpc.forms.list.key() })
        setLifecycleAction(null)
        setForceDelete(false)
        toast.success('Formulaire supprimé')
        await navigate({ to: '/admin' })
      },
      onError: (err) => {
        const message = err instanceof Error ? err.message : 'Suppression impossible'
        if (!forceDelete && /réponse|lead/i.test(message)) {
          setForceDelete(true)
        } else {
          toast.error(message)
        }
      },
    }),
  )

  const lifecyclePending =
    archiveMutation.isPending || restoreMutation.isPending || deleteMutation.isPending

  function confirmLifecycle() {
    if (lifecycleAction === 'archive') archiveMutation.mutate({ id: formId })
    if (lifecycleAction === 'restore') restoreMutation.mutate({ id: formId })
    if (lifecycleAction === 'delete') deleteMutation.mutate({ id: formId, force: forceDelete })
  }

  function handleSave() {
    let toSave: FormDefinition

    if (mode === 'json') {
      try {
        toSave = formDefinitionSchema.parse(JSON.parse(definitionJson))
        setJsonError(null)
      } catch {
        setJsonError('La définition doit être un JSON valide conforme au schéma.')
        return
      }
    } else {
      if (!definition) return
      const result = formDefinitionSchema.safeParse(definition)
      if (!result.success) {
        toast.error(result.error.issues[0]?.message ?? 'Définition de formulaire invalide')
        return
      }
      toSave = result.data
    }

    updateMutation.mutate({ id: formId, title, slug, definition: toSave })
  }

  if (formQuery.isLoading) {
    return (
      <Panel>
        <PanelBody className="py-10 text-sm text-text-secondary">Chargement du formulaire…</PanelBody>
      </Panel>
    )
  }

  if (!formQuery.data) {
    return (
      <Panel>
        <PanelBody className="py-10 text-sm text-destructive">Formulaire introuvable.</PanelBody>
      </Panel>
    )
  }

  const form = formQuery.data
  const status = form.status as FormStatus
  const campaigns = campaignsQuery.data ?? []
  const linkedCampaignId = resolveFormCampaignId(form)
  const linkedCampaign = linkedCampaignId
    ? (campaigns.find((c) => c.id === linkedCampaignId) ?? getCampaignById(linkedCampaignId))
    : undefined
  const published = status === 'published'
  const archived = status === 'archived'
  const normalizedSlug = slugify(slug)
  const slugChanged = normalizedSlug !== savedSlugRef.current
  const slugRedirectTtlDays = getClientSlugRedirectTtlDays()

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav aria-label="Fil d'Ariane" className="flex flex-wrap items-center gap-1.5 text-xs">
        <Link
          to="/admin"
          search={linkedCampaign ? { campaign: linkedCampaign.id } : {}}
          className="font-medium text-everest-green/65 no-underline transition-colors hover:text-everest-green"
        >
          Formulaires
        </Link>
        <span className="text-everest-green/35" aria-hidden>/</span>
        <span className="font-medium text-everest-green">{form.title}</span>
      </nav>

      {/* Soft UI Editor header card */}
      <Panel>
        <PanelBody className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0 flex-1 space-y-1.5">
              <input
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value)
                  markDirty()
                }}
                placeholder="Formulaire sans titre"
                aria-label="Titre du formulaire"
                readOnly={archived}
                className="w-full max-w-2xl truncate rounded-xl border border-transparent bg-transparent px-2 py-1 text-2xl font-semibold tracking-tight text-everest-green transition-colors duration-150 hover:border-everest-green/15 focus:border-everest-green/35 focus:bg-[#f8f6f1] focus:outline-none disabled:opacity-70"
              />
              <div className="flex flex-wrap items-center gap-2 px-2">
                <Badge
                  variant={FORM_STATUS_VARIANTS[status] ?? 'outline'}
                  className="normal-case tracking-normal"
                >
                  {FORM_STATUS_LABELS[status] ?? form.status}
                </Badge>
                {campaigns.length > 0 ? (
                  <AdminSelect
                    value={linkedCampaignId ?? ''}
                    disabled={archived || assignCampaignMutation.isPending}
                    onValueChange={(next) => {
                      const stored = form.campaignId ?? ''
                      if (stored === next) return
                      if (!next && getCampaignByFormSlug(form.slug)) return
                      assignCampaignMutation.mutate({
                        id: formId,
                        campaignId: next || null,
                      })
                    }}
                    options={[
                      ...(getCampaignByFormSlug(form.slug)
                        ? []
                        : [{ value: '', label: 'Sans campagne' }]),
                      ...campaigns.map((campaign) => ({
                        value: campaign.id,
                        label: campaign.shortName,
                      })),
                    ]}
                    placeholder="Campagne"
                    triggerClassName="h-8 w-[12rem]"
                  />
                ) : null}
                <span className="flex items-center font-mono text-xs text-everest-green/65">
                  /f/
                  <input
                    value={slug}
                    onChange={(e) => {
                      setSlug(e.target.value)
                      markDirty()
                    }}
                    aria-label="Slug du formulaire"
                    readOnly={archived}
                    size={Math.max(slug.length, 4)}
                    className={cn(
                      'rounded border bg-transparent px-1 font-mono text-xs text-everest-green transition-colors duration-150 hover:border-everest-green/20 focus:border-everest-green/40 focus:outline-none',
                      published && slugChanged
                        ? 'border-gold-20 bg-gold-10/40'
                        : 'border-transparent',
                    )}
                  />
                </span>
              </div>
              {published && slugChanged ? (
                <p className="mt-2 rounded-xl border border-gold-20 bg-gold-10/50 px-3 py-2 text-xs leading-relaxed text-night-80">
                  <span className="font-medium text-night-80">Changement de slug sur un formulaire en ligne.</span>{' '}
                  Après enregistrement,{' '}
                  <span className="font-mono text-everest-green">/f/{savedSlugRef.current}</span>{' '}
                  restera redirigé {describeSlugRedirectTtl(slugRedirectTtlDays)}. La nouvelle URL
                  sera <span className="font-mono text-everest-green">/f/{normalizedSlug}</span>.
                </p>
              ) : null}
              {archived ? (
                <p className="mt-2 rounded-xl border border-border bg-muted/40 px-3 py-2 text-xs leading-relaxed text-night-80">
                  Ce formulaire est archivé et n&apos;est plus accessible en ligne. Restaurez-le pour
                  le modifier ou le republier.
                </p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!archived && (dirty || updateMutation.isPending) ? (
                <Button
                  variant="everest"
                  size="sm"
                  onClick={handleSave}
                  disabled={updateMutation.isPending}
                >
                  {updateMutation.isPending ? 'Enregistrement…' : 'Enregistrer'}
                </Button>
              ) : !archived ? (
                <span className="inline-flex h-9 items-center rounded-full bg-everest-green/[0.06] px-3.5 text-xs font-medium text-everest-green">
                  Enregistré
                </span>
              ) : null}

              <Link to="/admin/forms/$formId/submissions" params={{ formId }}>
                <Button variant="secondary" size="sm">
                  <FileSpreadsheet className="size-3.5" aria-hidden />
                  Soumissions
                </Button>
              </Link>

              {archived ? (
                <Button
                  variant="everest"
                  size="sm"
                  onClick={() => {
                    setForceDelete(false)
                    setLifecycleAction('restore')
                  }}
                >
                  Restaurer
                </Button>
              ) : published ? (
                dirty ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => toast.message("Enregistrez vos modifications avant d'ouvrir le formulaire en ligne.")}
                  >
                    Voir en ligne
                    <ArrowUpRight className="size-3.5" aria-hidden />
                  </Button>
                ) : (
                  <Link to="/f/$slug" params={{ slug }} target="_blank">
                    <Button variant="secondary" size="sm">
                      Voir en ligne
                      <ArrowUpRight className="size-3.5" aria-hidden />
                    </Button>
                  </Link>
                )
              ) : (
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => publishMutation.mutate({ id: formId })}
                  disabled={publishMutation.isPending}
                >
                  {publishMutation.isPending ? 'Publication…' : 'Publier'}
                </Button>
              )}

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon">
                    <MoreHorizontal className="size-4" />
                    <span className="sr-only">Actions</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {archived ? (
                    <DropdownMenuItem
                      onClick={() => {
                        setForceDelete(false)
                        setLifecycleAction('restore')
                      }}
                    >
                      <RotateCcw className="size-4" />
                      Restaurer
                    </DropdownMenuItem>
                  ) : (
                    <DropdownMenuItem
                      onClick={() => {
                        setForceDelete(false)
                        setLifecycleAction('archive')
                      }}
                    >
                      <Archive className="size-4" />
                      Archiver
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    variant="destructive"
                    onClick={() => {
                      setForceDelete(false)
                      setLifecycleAction('delete')
                    }}
                  >
                    <Trash2 className="size-4" />
                    Supprimer
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-everest-green/[0.07] pt-4">
            <nav
              className="soft-well inline-flex items-center gap-1 rounded-full p-1"
              aria-label="Sections de l'éditeur"
            >
              {(
                [
                  { id: 'build', label: 'Éditeur' },
                  { id: 'results', label: 'Résultats' },
                ] as const
              ).map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={cn(
                    'rounded-full px-4 py-1.5 text-xs font-medium transition-colors sm:text-sm',
                    tab === id
                      ? 'soft-pill-active text-white'
                      : 'text-everest-green/70 hover:bg-white/75 hover:text-everest-green',
                  )}
                >
                  {label}
                </button>
              ))}
            </nav>

            {tab === 'build' && !archived ? (
              <button
                type="button"
                onClick={() => switchMode(mode === 'builder' ? 'json' : 'builder')}
                className="rounded-full border border-everest-green/12 bg-white px-3.5 py-1.5 text-xs font-medium text-everest-green/75 transition-colors hover:border-everest-green/30 hover:text-everest-green"
              >
                {mode === 'builder' ? '{ } Modifier le JSON' : "← Retour à l'éditeur"}
              </button>
            ) : null}
          </div>
        </PanelBody>
      </Panel>

      {/* Build tab */}
      {tab === 'build' ? (
        archived ? (
          <Panel>
            <PanelBody className="py-10 text-center text-sm text-muted-foreground">
              L&apos;éditeur est en lecture seule tant que le formulaire est archivé. Utilisez
              Restaurer pour le réactiver.
            </PanelBody>
          </Panel>
        ) : mode === 'builder' && definition ? (
          <FormBuilder
            definition={definition}
            previewTitle={title.trim() || 'Aperçu'}
            onChange={(next) => {
              setDefinition(next)
              markDirty()
            }}
          />
        ) : (
          <Panel className="max-w-3xl">
            <PanelBody className="space-y-2.5">
              <Label htmlFor="definition">Définition JSON</Label>
              <Textarea
                id="definition"
                value={definitionJson}
                onChange={(e) => {
                  setDefinitionJson(e.target.value)
                  markDirty()
                }}
                rows={24}
                className="font-mono text-xs"
              />
              {jsonError ? <p className="text-sm text-destructive">{jsonError}</p> : null}
            </PanelBody>
          </Panel>
        )
      ) : null}

      {/* Results tab */}
      {tab === 'results' ? (
        <div className="max-w-3xl space-y-6">
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {(
              [
                { label: 'Vues', value: statsQuery.data?.views ?? 0 },
                { label: 'Démarrages', value: statsQuery.data?.starts ?? 0 },
                { label: 'Complétions', value: statsQuery.data?.completions ?? 0 },
                { label: 'Taux de complétion', value: `${statsQuery.data?.completionRate ?? 0}%` },
              ] as const
            ).map(({ label, value }) => (
              <div key={label} className="soft-surface rounded-2xl p-4 sm:p-5">
                <dt className="text-[11px] font-medium text-everest-green/60">{label}</dt>
                <dd className="mt-1.5 text-2xl font-semibold tabular-nums text-everest-green">
                  {value}
                </dd>
              </div>
            ))}
          </dl>

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-everest-green">Entonnoir</h2>
              <Link to="/admin/forms/$formId/submissions" params={{ formId }}>
                <Button variant="everest" size="sm">
                  Parcourir les soumissions
                  <ArrowUpRight className="size-3.5" aria-hidden />
                </Button>
              </Link>
            </div>

            {analyticsQuery.data?.funnel.length ? (
              <Panel>
                <PanelBody className="divide-y divide-everest-green/[0.07] p-0">
                  {analyticsQuery.data.funnel.map((row) => (
                    <div key={row.eventType} className="flex items-center justify-between px-6 py-3.5 text-sm">
                      <span className="text-night-80">{formatAnalyticsEvent(row.eventType)}</span>
                      <span className="font-semibold tabular-nums text-everest-green">{row.count}</span>
                    </div>
                  ))}
                </PanelBody>
              </Panel>
            ) : (
              <Panel>
                <PanelBody className="py-10 text-center text-sm text-text-secondary">
                  Pas encore d&apos;activité. {published ? 'Partagez' : 'Publiez le formulaire et partagez'}{' '}
                  <span className="font-mono text-everest-green">/f/{form.slug}</span> pour commencer à
                  collecter des données.
                </PanelBody>
              </Panel>
            )}
          </section>
        </div>
      ) : null}

      <AlertDialog
        open={Boolean(lifecycleAction)}
        onOpenChange={(open) => {
          if (!open) {
            setLifecycleAction(null)
            setForceDelete(false)
          }
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {lifecycleAction === 'archive'
                ? 'Archiver ce formulaire ?'
                : lifecycleAction === 'restore'
                  ? 'Restaurer ce formulaire ?'
                  : forceDelete
                    ? 'Supprimer avec les données ?'
                    : 'Supprimer ce formulaire ?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {lifecycleAction === 'archive'
                ? 'Le formulaire ne sera plus accessible en ligne. Les réponses et leads sont conservés.'
                : lifecycleAction === 'restore'
                  ? 'Le formulaire repassera en brouillon.'
                  : forceDelete
                    ? 'Toutes les réponses, leads et statistiques seront supprimés définitivement.'
                    : 'La suppression est immédiate pour les formulaires sans données.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={lifecyclePending}>Annuler</AlertDialogCancel>
            <AlertDialogAction
              disabled={lifecyclePending}
              onClick={confirmLifecycle}
              className={cn(
                lifecycleAction === 'delete' &&
                  'bg-destructive hover:bg-destructive/90 focus-visible:shadow-[0_0_0_3px_rgba(220,38,38,0.2)]',
              )}
            >
              {lifecycleAction === 'archive'
                ? 'Archiver'
                : lifecycleAction === 'restore'
                  ? 'Restaurer'
                  : 'Supprimer'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
