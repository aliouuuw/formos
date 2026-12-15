import { Add01Icon, Cancel01Icon } from '@hugeicons/core-free-icons'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'

import { AdminSelect } from '#/components/admin/admin-select'
import {
  FormsListPanel,
  type FormListItem,
  type FormView,
} from '#/components/admin/forms-workspace'
import { EmptyState } from '#/components/empty-state'
import { MastheadFigure, PageHeader } from '#/components/page-header'
import { Button, Icon, Input, Panel, PanelBody } from '#/components/ui'
import { getCampaignById, resolveFormCampaignId } from '#/lib/campaigns'
import { orpc } from '#/orpc/client'

type FormsSearch = {
  view?: FormView
  campaign?: string
  compose?: boolean
}

export const Route = createFileRoute('/admin/')({
  validateSearch: (search: Record<string, unknown>): FormsSearch => ({
    view: search.view === 'archived' ? 'archived' : undefined,
    campaign: typeof search.campaign === 'string' && search.campaign ? search.campaign : undefined,
    compose: search.compose === true || search.compose === 'true' ? true : undefined,
  }),
  component: AdminDashboard,
})

function AdminDashboard() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const search = Route.useSearch()
  const view: FormView = search.view === 'archived' ? 'archived' : 'active'

  const [title, setTitle] = useState('')
  const [composerOpen, setComposerOpen] = useState(Boolean(search.compose))
  const [composerCampaign, setComposerCampaign] = useState(search.campaign ?? '')
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [forceDeleteTarget, setForceDeleteTarget] = useState<FormListItem | null>(null)

  const formsQuery = useQuery(
    orpc.forms.list.queryOptions({ input: { view: 'all' } }),
  )
  const campaignsQuery = useQuery(orpc.campaigns.list.queryOptions({ input: undefined }))
  const campaigns = campaignsQuery.data ?? []
  const selectedCampaignId =
    search.campaign && campaigns.some((campaign) => campaign.id === search.campaign)
      ? search.campaign
      : 'all'

  useEffect(() => {
    if (selectedCampaignId !== 'all') {
      setComposerCampaign(selectedCampaignId)
    }
  }, [selectedCampaignId])

  const allForms = (formsQuery.data ?? []).map((form) => {
    const campaignId = resolveFormCampaignId(form)
    return {
      ...form,
      campaignLabel: campaignId
        ? (campaigns.find((campaign) => campaign.id === campaignId)?.shortName ??
          getCampaignById(campaignId)?.shortName ?? campaignId)
        : null,
    }
  })

  const scopedForms = useMemo(() => {
    if (selectedCampaignId === 'all') return allForms
    return allForms.filter((form) => resolveFormCampaignId(form) === selectedCampaignId)
  }, [allForms, selectedCampaignId])

  const counts = useMemo(() => {
    let published = 0
    let draft = 0
    let archived = 0
    for (const form of scopedForms) {
      if (form.status === 'published') published += 1
      else if (form.status === 'archived') archived += 1
      else draft += 1
    }
    return { published, draft, archived, total: scopedForms.length }
  }, [scopedForms])

  const visibleForms = useMemo(() => {
    if (view === 'archived') {
      return scopedForms.filter((form) => form.status === 'archived')
    }
    return scopedForms.filter((form) => form.status !== 'archived')
  }, [scopedForms, view])

  const setView = (next: FormView) => {
    void navigate({
      to: '/admin',
      search: {
        ...(selectedCampaignId !== 'all' ? { campaign: selectedCampaignId } : {}),
        ...(next === 'archived' ? { view: 'archived' as const } : {}),
      },
      replace: true,
    })
  }

  const invalidateForms = async () => {
    await queryClient.invalidateQueries({ queryKey: orpc.forms.list.key() })
  }

  const createMutation = useMutation(
    orpc.forms.create.mutationOptions({
      onSuccess: async (created) => {
        await invalidateForms()
        setTitle('')
        setComposerOpen(false)
        toast.success('Formulaire créé')
        if (created?.id) {
          await navigate({ to: '/admin/forms/$formId', params: { formId: created.id } })
        }
      },
      onError: (err) => {
        toast.error(err instanceof Error ? err.message : 'Impossible de créer le formulaire')
      },
    }),
  )

  const archiveMutation = useMutation(
    orpc.forms.archive.mutationOptions({
      onSuccess: async () => {
        await invalidateForms()
        toast.success('Formulaire archivé')
      },
      onError: (err) => {
        toast.error(err instanceof Error ? err.message : 'Archivage impossible')
      },
      onSettled: () => setPendingId(null),
    }),
  )

  const restoreMutation = useMutation(
    orpc.forms.restore.mutationOptions({
      onSuccess: async () => {
        await invalidateForms()
        setView('active')
        toast.success('Formulaire restauré en brouillon')
      },
      onError: (err) => {
        toast.error(err instanceof Error ? err.message : 'Restauration impossible')
      },
      onSettled: () => setPendingId(null),
    }),
  )

  const deleteMutation = useMutation(
    orpc.forms.delete.mutationOptions({
      onSuccess: async () => {
        await invalidateForms()
        setForceDeleteTarget(null)
        toast.success('Formulaire supprimé')
      },
      onError: (err) => {
        const message = err instanceof Error ? err.message : 'Suppression impossible'
        toast.error(message)
      },
      onSettled: () => setPendingId(null),
    }),
  )

  async function handleArchive(form: FormListItem) {
    setPendingId(form.id)
    await archiveMutation.mutateAsync({ id: form.id })
  }

  async function handleRestore(form: FormListItem) {
    setPendingId(form.id)
    await restoreMutation.mutateAsync({ id: form.id })
  }

  async function handleDelete(form: FormListItem, force?: boolean) {
    setPendingId(form.id)
    try {
      await deleteMutation.mutateAsync({ id: form.id, force })
    } catch (err) {
      const message = err instanceof Error ? err.message : ''
      if (!force && /réponse|lead/i.test(message)) {
        setForceDeleteTarget(form)
      }
    }
  }

  async function handleConfirmForceDelete() {
    if (!forceDeleteTarget) return
    await handleDelete(forceDeleteTarget, true)
  }

  function submitCreate() {
    if (!title.trim()) return
    if (campaigns.length > 0 && !composerCampaign) {
      toast.error('Choisissez une campagne')
      return
    }
    createMutation.mutate({
      title: title.trim(),
      ...(composerCampaign ? { campaignId: composerCampaign } : {}),
    })
  }

  const showEmptyWorkspace =
    !formsQuery.isLoading && counts.total === 0 && view === 'active' && selectedCampaignId === 'all'
  const showComposer = composerOpen || showEmptyWorkspace
  const campaignName =
    campaigns.find((campaign) => campaign.id === selectedCampaignId)?.shortName

  return (
    <div className="space-y-6">
      <PageHeader
        title="Formulaires"
        description={
          campaignName
            ? `Formulaires de ${campaignName}.`
            : 'Gérez vos formulaires et consultez leurs soumissions.'
        }
        meta={
          counts.total > 0 ? (
            <>
              <MastheadFigure value={counts.published} label={`publié${counts.published !== 1 ? 's' : ''}`} />
              <MastheadFigure value={counts.draft} label={`brouillon${counts.draft !== 1 ? 's' : ''}`} />
            </>
          ) : null
        }
        actions={
          !showComposer ? (
            <Button
              variant="everest"
              size="sm"
              onClick={() => setComposerOpen(true)}
            >
              <Icon icon={Add01Icon} size={15} />
              Nouveau formulaire
            </Button>
          ) : null
        }
      />

      {showComposer ? (
        <Panel>
          <PanelBody className="flex flex-col gap-3 sm:flex-row sm:items-center">
            {campaigns.length > 0 ? (
              <AdminSelect
                value={composerCampaign}
                onValueChange={setComposerCampaign}
                options={campaigns.map((campaign) => ({
                  value: campaign.id,
                  label: campaign.shortName,
                }))}
                placeholder="Campagne"
                triggerClassName="w-full sm:w-[14rem]"
              />
            ) : null}
            <div className="min-w-0 flex-1">
              <Input
                autoFocus
                placeholder="Nom du formulaire (ex: Souscription IPO Coris Bank Bénin)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') submitCreate()
                  if (e.key === 'Escape' && !showEmptyWorkspace) {
                    setComposerOpen(false)
                  }
                }}
              />
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="everest"
                size="sm"
                onClick={submitCreate}
                disabled={!title.trim() || createMutation.isPending || (campaigns.length > 0 && !composerCampaign)}
              >
                {createMutation.isPending ? 'Création…' : 'Créer et éditer'}
              </Button>
              {!showEmptyWorkspace ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => {
                    setComposerOpen(false)
                    setTitle('')
                  }}
                  aria-label="Fermer"
                >
                  <Icon icon={Cancel01Icon} size={15} />
                </Button>
              ) : null}
            </div>
          </PanelBody>
        </Panel>
      ) : null}

      {showEmptyWorkspace ? (
        <EmptyState
          title="Aucun formulaire"
          description="Créez votre premier formulaire ci-dessus. Publiez-le quand vous êtes prêt à partager /f/slug."
        />
      ) : (
        <FormsListPanel
          forms={visibleForms}
          activeCount={counts.total - counts.archived}
          archivedCount={counts.archived}
          view={view}
          onViewChange={setView}
          isLoading={formsQuery.isLoading}
          pendingId={pendingId}
          onArchive={(form) => void handleArchive(form)}
          onRestore={(form) => void handleRestore(form)}
          onDelete={(form, force) => void handleDelete(form, force)}
          forceDeleteTarget={forceDeleteTarget}
          onConfirmForceDelete={() => void handleConfirmForceDelete()}
          onCancelForceDelete={() => setForceDeleteTarget(null)}
          showCampaign={selectedCampaignId === 'all'}
          emptyLabel={
            campaignName
              ? `Aucun formulaire actif pour ${campaignName}.`
              : undefined
          }
        />
      )}
    </div>
  )
}
