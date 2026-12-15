import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'

import { LeadDetailPanel } from '#/components/admin/lead-detail-panel'
import {
  agentOptionsForLead,
  LeadsBulkBar,
  LeadsInsightsCollapsible,
  LeadsPagination,
  LeadsSummaryBar,
  LeadsTable,
  LeadsToolbar,
} from '#/components/admin/leads-workspace'
import { EmptyState } from '#/components/empty-state'
import { PageHeader } from '#/components/page-header'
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
import { Button, Panel, PanelBody } from '#/components/ui'
import type { LeadStatus } from '#/lib/form-types'
import { getCampaignById, listCampaigns } from '#/lib/campaigns'
import { LEAD_LIST_SORTS, LEAD_UNASSIGNED, type LeadListSort } from '#/lib/lead-admin'
import { LEAD_PIPELINE_STATUSES, LEAD_STATUS_LABELS } from '#/lib/lead-status'
import { client, orpc } from '#/orpc/client'

type LeadsSearch = {
  campaign?: string
  status?: LeadStatus | 'all'
  assignee?: string
  q?: string
  sort?: LeadListSort
  page?: number
  aged?: boolean
  lead?: string
}

const VALID_STATUSES = new Set<string>([...LEAD_PIPELINE_STATUSES, 'archived', 'all'])
const VALID_SORTS = new Set<string>(LEAD_LIST_SORTS)
/** Statuses every campaign config counts as a conversion (see `conversionStatuses`). */
const CONVERSION_STATUSES = new Set<string>(['souscrit', 'won'])

export const Route = createFileRoute('/admin/leads')({
  validateSearch: (search: Record<string, unknown>): LeadsSearch => {
    const pageRaw = typeof search.page === 'number' ? search.page : Number(search.page)
    return {
      campaign: typeof search.campaign === 'string' && search.campaign ? search.campaign : undefined,
      status:
        typeof search.status === 'string' && VALID_STATUSES.has(search.status)
          ? (search.status as LeadStatus | 'all')
          : undefined,
      assignee: typeof search.assignee === 'string' && search.assignee ? search.assignee : undefined,
      q: typeof search.q === 'string' && search.q ? search.q : undefined,
      sort:
        typeof search.sort === 'string' && VALID_SORTS.has(search.sort)
          ? (search.sort as LeadListSort)
          : undefined,
      page: Number.isFinite(pageRaw) && pageRaw > 1 ? Math.floor(pageRaw) : undefined,
      aged: search.aged === true || search.aged === 'true' ? true : undefined,
      lead: typeof search.lead === 'string' && search.lead ? search.lead : undefined,
    }
  },
  component: LeadsPage,
})

function downloadCsv(csv: string, filename: string) {
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

function downloadBase64Pdf(base64: string, filename: string, contentType: string) {
  const binary = atob(base64)
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0))
  const url = URL.createObjectURL(new Blob([bytes], { type: contentType }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

type PendingLeadAction =
  | { type: 'archive'; ids: string[]; name: string }
  | { type: 'restore'; ids: string[]; name: string }
  | { type: 'delete'; ids: string[]; name: string }

function LeadsPage() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const urlSearch = Route.useSearch()

  const campaignId: string | 'all' = urlSearch.campaign ?? 'all'
  const statusFilter: LeadStatus | 'all' = urlSearch.status ?? 'all'
  const assigneeFilter = urlSearch.assignee ?? 'all'
  const sort: LeadListSort = urlSearch.sort ?? 'created_desc'
  const page = urlSearch.page ?? 1
  const agedOnly = Boolean(urlSearch.aged)
  const selectedLeadId = urlSearch.lead ?? null

  const [searchInput, setSearchInput] = useState(urlSearch.q ?? '')
  const deferredSearch = useDeferredValue(searchInput.trim())
  const [exporting, setExporting] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set())
  const [pendingAction, setPendingAction] = useState<PendingLeadAction | null>(null)

  useEffect(() => {
    setSearchInput(urlSearch.q ?? '')
  }, [urlSearch.q])

  const updateSearch = (patch: Partial<LeadsSearch>) => {
    void navigate({
      to: '/admin/leads',
      search: (prev) => {
        const merged: LeadsSearch = { ...prev, ...patch }
        return {
          campaign: merged.campaign && merged.campaign !== 'all' ? merged.campaign : undefined,
          status: merged.status && merged.status !== 'all' ? merged.status : undefined,
          assignee: merged.assignee && merged.assignee !== 'all' ? merged.assignee : undefined,
          q: merged.q?.trim() ? merged.q.trim() : undefined,
          sort: merged.sort && merged.sort !== 'created_desc' ? merged.sort : undefined,
          page: merged.page && merged.page > 1 ? merged.page : undefined,
          aged: merged.aged ? true : undefined,
          lead: merged.lead || undefined,
        }
      },
      replace: true,
    })
  }

  useEffect(() => {
    if ((urlSearch.q ?? '') === deferredSearch) return
    updateSearch({ q: deferredSearch || undefined, page: 1 })
  }, [deferredSearch])

  const pageSize = 50

  const campaignsQuery = useQuery(orpc.campaigns.list.queryOptions({ input: undefined }))
  const campaigns = campaignsQuery.data ?? listCampaigns()

  const listInput = useMemo(
    () => ({
      campaignId: campaignId === 'all' ? undefined : campaignId,
      status: statusFilter === 'all' ? undefined : statusFilter,
      assignee: assigneeFilter === 'all' ? undefined : assigneeFilter,
      q: deferredSearch || undefined,
      sort,
      page,
      pageSize,
      agedOnly: agedOnly || undefined,
    }),
    [campaignId, statusFilter, assigneeFilter, deferredSearch, sort, page, agedOnly],
  )

  const statsInput = useMemo(
    () => ({
      campaignId: campaignId === 'all' ? undefined : campaignId,
    }),
    [campaignId],
  )

  const leadsQuery = useQuery(orpc.leads.list.queryOptions({ input: listInput }))
  const statsQuery = useQuery(orpc.leads.stats.queryOptions({ input: statsInput }))
  const insightsQuery = useQuery(
    orpc.leads.insights.queryOptions({
      input: { campaignId: campaignId === 'all' ? undefined : campaignId },
    }),
  )

  const selectedCampaign =
    campaignId === 'all'
      ? undefined
      : (getCampaignById(campaignId) ?? campaigns.find((c) => c.id === campaignId))

  const agentOptions = useMemo(() => {
    if (selectedCampaign && 'agentOptions' in selectedCampaign && selectedCampaign.agentOptions) {
      return selectedCampaign.agentOptions
    }
    if (selectedCampaign && 'agents' in selectedCampaign) {
      return [
        { value: '', label: 'Non assigné' },
        ...selectedCampaign.agents.map((a: { id: string; label: string }) => ({
          value: a.id,
          label: a.label,
        })),
      ]
    }
    const fromApi = campaignsQuery.data?.flatMap((c) => c.agentOptions.filter((o) => o.value))
    const uniqueAgents = new Map(fromApi?.map((agent) => [agent.value, agent]))
    return [{ value: '', label: 'Non assigné' }, ...uniqueAgents.values()]
  }, [selectedCampaign, campaignsQuery.data])

  const assigneeFilterOptions = useMemo(() => {
    const agents = agentOptions.filter((o) => o.value)
    return [
      { value: 'all', label: 'Tous' },
      { value: LEAD_UNASSIGNED, label: 'Non assigné' },
      ...agents,
    ]
  }, [agentOptions])

  const intentLabels = useMemo(() => {
    const map = new Map<string, string>()
    for (const c of campaigns) {
      for (const f of c.forms) map.set(f.intent, f.intentLabel)
    }
    return map
  }, [campaigns])

  const statusOptions = useMemo(
    () =>
      LEAD_PIPELINE_STATUSES.map((status) => ({
        value: status,
        label: LEAD_STATUS_LABELS[status],
      })),
    [],
  )

  const invalidateLeadQueries = async () => {
    await queryClient.invalidateQueries({ queryKey: orpc.leads.list.key() })
    await queryClient.invalidateQueries({ queryKey: orpc.leads.stats.key() })
    await queryClient.invalidateQueries({ queryKey: orpc.leads.insights.key() })
  }

  const [celebrateId, setCelebrateId] = useState<string | null>(null)
  useEffect(() => {
    if (!celebrateId) return
    const timer = window.setTimeout(() => setCelebrateId(null), 1900)
    return () => window.clearTimeout(timer)
  }, [celebrateId])

  const updateStatusMutation = useMutation(
    orpc.leads.updateStatus.mutationOptions({
      onSuccess: async (_result, variables) => {
        await invalidateLeadQueries()
        if (CONVERSION_STATUSES.has(variables.status)) {
          setCelebrateId(variables.id)
          const lead = leads.find((item) => item.id === variables.id)
          toast.success(`${LEAD_STATUS_LABELS[variables.status]}: ${lead ? leadLabel(lead) : 'lead'}`, {
            description: 'Compté dans les conversions de la campagne.',
          })
          return
        }
        toast.success('Statut mis à jour')
      },
      onError: (err) => {
        toast.error(err instanceof Error ? err.message : 'Impossible de mettre à jour le statut')
      },
    }),
  )

  const updateAssigneeMutation = useMutation(
    orpc.leads.updateAssignee.mutationOptions({
      onSuccess: async () => {
        await invalidateLeadQueries()
        toast.success('Agent assigné')
      },
      onError: (err) => {
        toast.error(err instanceof Error ? err.message : "Impossible d'assigner l'agent")
      },
    }),
  )

  const bulkStatusMutation = useMutation(
    orpc.leads.bulkUpdateStatus.mutationOptions({
      onSuccess: async (result) => {
        await invalidateLeadQueries()
        setSelectedIds(new Set())
        if (result.skipped > 0) {
          toast.success(
            `${result.updated} statut(s) mis à jour · ${result.skipped} ignoré(s)`,
          )
        } else {
          toast.success(`${result.updated} statut(s) mis à jour`)
        }
      },
      onError: (err) => {
        toast.error(err instanceof Error ? err.message : 'Impossible de mettre à jour les statuts')
      },
    }),
  )

  const bulkAssigneeMutation = useMutation(
    orpc.leads.bulkUpdateAssignee.mutationOptions({
      onSuccess: async (result) => {
        await invalidateLeadQueries()
        setSelectedIds(new Set())
        if (result.skipped > 0) {
          toast.success(
            `${result.updated} lead(s) assigné(s) · ${result.skipped} ignoré(s)`,
          )
        } else {
          toast.success(
            result.updated > 0
              ? `${result.updated} lead(s) mis à jour`
              : 'Aucun lead mis à jour',
          )
        }
      },
      onError: (err) => {
        toast.error(err instanceof Error ? err.message : "Impossible d'assigner les agents")
      },
    }),
  )

  const deleteLeadMutation = useMutation(
    orpc.leads.delete.mutationOptions({
      onSuccess: async () => {
        await invalidateLeadQueries()
        updateSearch({ lead: undefined })
        setPendingAction(null)
        toast.success('Lead supprimé')
      },
      onError: (err) => {
        toast.error(err instanceof Error ? err.message : 'Impossible de supprimer le lead')
      },
    }),
  )

  const bulkDeleteMutation = useMutation(
    orpc.leads.bulkDelete.mutationOptions({
      onSuccess: async (result) => {
        await invalidateLeadQueries()
        setSelectedIds(new Set())
        setPendingAction(null)
        toast.success(`${result.deleted} lead(s) supprimé(s)`)
      },
      onError: (err) => {
        toast.error(err instanceof Error ? err.message : 'Impossible de supprimer les leads')
      },
    }),
  )

  const leads = leadsQuery.data?.items ?? []
  const total = leadsQuery.data?.total ?? 0
  const hasMore = leadsQuery.data?.hasMore ?? false
  const stats = statsQuery.data
  const insights = insightsQuery.data

  const filterKey = useMemo(
    () =>
      JSON.stringify({
        campaignId: listInput.campaignId,
        status: listInput.status,
        assignee: listInput.assignee,
        q: listInput.q,
        sort: listInput.sort,
        agedOnly: listInput.agedOnly,
      }),
    [
      listInput.campaignId,
      listInput.status,
      listInput.assignee,
      listInput.q,
      listInput.sort,
      listInput.agedOnly,
    ],
  )

  useEffect(() => {
    setSelectedIds(new Set())
  }, [filterKey])

  const pageIds = leads.map((l) => l.id)
  const allPageSelected =
    pageIds.length > 0 && pageIds.every((id) => selectedIds.has(id))

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleSelectAllPage = () => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (allPageSelected) {
        for (const id of pageIds) next.delete(id)
      } else {
        for (const id of pageIds) next.add(id)
      }
      return next
    })
  }

  const selectedIdList = useMemo(() => [...selectedIds], [selectedIds])
  const bulkBusy =
    bulkStatusMutation.isPending ||
    bulkAssigneeMutation.isPending ||
    bulkDeleteMutation.isPending ||
    exporting

  const handleExport = async () => {
    setExporting(true)
    try {
      const result = await client.leads.exportCsv({
        campaignId: listInput.campaignId,
        status: listInput.status,
        assignee: listInput.assignee,
        q: listInput.q,
        sort: listInput.sort,
        agedOnly: listInput.agedOnly,
      })
      if (!result.csv) {
        toast.message('Aucun lead à exporter pour ces filtres')
        return
      }
      downloadCsv(result.csv, `leads-${campaignId}-${new Date().toISOString().slice(0, 10)}.csv`)
      toast.success(`${result.count} lead(s) exporté(s)`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Échec de l'export")
    } finally {
      setExporting(false)
    }
  }

  const handleExportSelected = async () => {
    if (selectedIdList.length === 0) return
    setExporting(true)
    try {
      const result = await client.leads.exportCsv({ ids: selectedIdList })
      if (!result.csv) {
        toast.message('Aucun lead à exporter')
        return
      }
      downloadCsv(
        result.csv,
        `leads-selection-${new Date().toISOString().slice(0, 10)}.csv`,
      )
      toast.success(`${result.count} lead(s) exporté(s)`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Échec de l'export")
    } finally {
      setExporting(false)
    }
  }

  const handleExportOne = async (id: string) => {
    setExporting(true)
    try {
      const result = await client.leads.exportCsv({ ids: [id] })
      if (!result.csv) {
        toast.message('Aucun lead à exporter')
        return
      }
      downloadCsv(result.csv, `lead-${id.slice(0, 8)}-${new Date().toISOString().slice(0, 10)}.csv`)
      toast.success('CSV téléchargé')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Échec de l'export")
    } finally {
      setExporting(false)
    }
  }

  const handleDownloadPdf = async (lead: {
    id: string
    formId: string
    submissionId: string
    form?: { id?: string } | null
  }) => {
    const formId = lead.form?.id ?? lead.formId
    try {
      const data = await client.submissions.generateBulletinPdf({
        formId,
        submissionId: lead.submissionId,
      })
      downloadBase64Pdf(data.base64, data.filename, data.contentType)
      toast.success('Bulletin PDF téléchargé')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Échec de la génération PDF')
    }
  }

  const confirmPendingAction = () => {
    if (!pendingAction) return
    if (pendingAction.type === 'delete') {
      if (pendingAction.ids.length === 1) {
        deleteLeadMutation.mutate({ id: pendingAction.ids[0]! })
      } else {
        bulkDeleteMutation.mutate({ ids: pendingAction.ids })
      }
      return
    }
    const status = pendingAction.type === 'archive' ? 'archived' : 'new'
    if (pendingAction.ids.length === 1) {
      updateStatusMutation.mutate(
        { id: pendingAction.ids[0]!, status },
        { onSuccess: () => setPendingAction(null) },
      )
    } else {
      bulkStatusMutation.mutate(
        { ids: pendingAction.ids, status },
        { onSuccess: () => setPendingAction(null) },
      )
    }
  }

  const leadLabel = (lead: { id: string; name?: string | null; email?: string | null }) =>
    lead.name ?? lead.email ?? `Lead ${lead.id.slice(0, 8)}`

  const resolveLeadCampaign = (lead: {
    campaignId?: string | null
    form?: { slug?: string; campaignId?: string | null } | null
  }) => {
    const id = lead.campaignId ?? lead.form?.campaignId
    if (id) return campaigns.find((campaign) => campaign.id === id)
    if (lead.form?.slug) {
      return campaigns.find((c) => c.forms.some((f) => f.slug === lead.form?.slug))
    }
    return undefined
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Leads"
        description={
          selectedCampaign
            ? `Suivi des prospects de ${selectedCampaign.name}.`
            : 'Suivez les prospects et organisez les relances.'
        }
        meta={
          stats ? (
            <LeadsSummaryBar
              stats={stats}
              unassignedActive={assigneeFilter === LEAD_UNASSIGNED}
              agedActive={agedOnly}
              onUnassigned={() => {
                updateSearch({
                  assignee: assigneeFilter === LEAD_UNASSIGNED ? 'all' : LEAD_UNASSIGNED,
                  aged: false,
                  page: 1,
                })
              }}
              onAged={() => {
                updateSearch({
                  aged: !agedOnly,
                  status: !agedOnly ? 'all' : statusFilter,
                  page: 1,
                })
              }}
            />
          ) : null
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              disabled={exporting || total === 0}
              onClick={() => void handleExport()}
            >
              {exporting ? 'Export…' : 'Exporter CSV'}
            </Button>
          </div>
        }
      />


      <Panel className="overflow-hidden">
        <LeadsToolbar
          search={searchInput}
          onSearchChange={(value) => {
            setSearchInput(value)
          }}
          archived={statusFilter === 'archived'}
          archivedCount={stats?.archived}
          onArchivedChange={(archived) => {
            updateSearch({
              status: archived ? 'archived' : 'all',
              aged: false,
              page: 1,
            })
            setSelectedIds(new Set())
          }}
          statusFilter={statusFilter}
          onStatusFilterChange={(value) => {
            updateSearch({ status: value, aged: false, page: 1 })
          }}
          assigneeFilter={assigneeFilter}
          onAssigneeFilterChange={(value) => {
            updateSearch({ assignee: value, page: 1 })
          }}
          assigneeOptions={assigneeFilterOptions}
          sort={sort}
          onSortChange={(value) => {
            updateSearch({ sort: value, page: 1 })
          }}
          agedOnly={agedOnly}
          onResetFilters={() => {
            setSearchInput('')
            updateSearch({
              q: undefined,
              status: statusFilter === 'archived' ? 'archived' : 'all',
              assignee: 'all',
              sort: 'created_desc',
              aged: false,
              page: 1,
            })
          }}
          onAgedOnlyChange={(value) => {
            updateSearch({
              aged: value,
              status: value ? 'all' : statusFilter,
              page: 1,
            })
          }}
        />

        <LeadsBulkBar
          selectedCount={selectedIds.size}
          pageCount={pageIds.length}
          allPageSelected={allPageSelected}
          statusOptions={statusOptions}
          agentOptions={agentOptions}
          archivedView={statusFilter === 'archived'}
          busy={bulkBusy}
          onTogglePage={toggleSelectAllPage}
          onClear={() => setSelectedIds(new Set())}
          onBulkStatus={(status) =>
            bulkStatusMutation.mutate({ ids: selectedIdList, status })
          }
          onBulkAssignee={(assignee) =>
            bulkAssigneeMutation.mutate({ ids: selectedIdList, assignee })
          }
          onExportSelected={() => void handleExportSelected()}
          onArchiveSelected={() =>
            setPendingAction({
              type: 'archive',
              ids: selectedIdList,
              name: `${selectedIdList.length} leads sélectionnés`,
            })
          }
          onRestoreSelected={() =>
            setPendingAction({
              type: 'restore',
              ids: selectedIdList,
              name: `${selectedIdList.length} leads sélectionnés`,
            })
          }
          onDeleteSelected={() =>
            setPendingAction({
              type: 'delete',
              ids: selectedIdList,
              name: `${selectedIdList.length} leads sélectionnés`,
            })
          }
        />

        {leadsQuery.isLoading ? (
          <PanelBody className="py-12 text-sm text-text-secondary">Chargement des leads…</PanelBody>
        ) : leads.length === 0 ? (
          <div className="px-6 py-12">
            <EmptyState
              className="border-0 bg-transparent shadow-none"
              title={statusFilter === 'archived' ? 'Aucun lead archivé' : 'Aucun lead dans cette vue'}
              description={
                statusFilter === 'archived'
                  ? 'Les leads archivés depuis le menu Actions apparaîtront ici.'
                  : selectedCampaign
                    ? `Publiez les formulaires de « ${selectedCampaign.shortName ?? selectedCampaign.name} » et partagez la landing avec des UTMs.`
                    : 'Créez ou publiez des formulaires, puis partagez-les avec des liens UTM.'
              }
            />
          </div>
        ) : (
          <>
            <LeadsTable
              leads={leads}
              intentLabels={intentLabels}
              campaignLabel={(lead) => selectedCampaign ? undefined : resolveLeadCampaign(lead)?.shortName}
              agentOptions={agentOptions}
              campaigns={campaignsQuery.data}
              selectedIds={selectedIds}
              onToggleSelect={toggleSelect}
              onToggleSelectAll={toggleSelectAllPage}
              onOpen={(id) => updateSearch({ lead: id })}
              onStatusChange={(id, status) => updateStatusMutation.mutate({ id, status })}
              celebrateId={celebrateId}
              onAssigneeChange={(id, assignee) =>
                updateAssigneeMutation.mutate({ id, assignee })
              }
              onExportCsv={(id) => void handleExportOne(id)}
              onDownloadPdf={(lead) => void handleDownloadPdf(lead)}
              onArchive={(id) => {
                const lead = leads.find((item) => item.id === id)
                if (!lead) return
                setPendingAction({ type: 'archive', ids: [id], name: leadLabel(lead) })
              }}
              onRestore={(id) => {
                const lead = leads.find((item) => item.id === id)
                if (!lead) return
                setPendingAction({ type: 'restore', ids: [id], name: leadLabel(lead) })
              }}
              onDelete={(id) => {
                const lead = leads.find((item) => item.id === id)
                if (!lead) return
                setPendingAction({ type: 'delete', ids: [id], name: leadLabel(lead) })
              }}
            />
            <LeadsPagination
              page={page}
              pageSize={pageSize}
              total={total}
              hasMore={hasMore}
              isFetching={leadsQuery.isFetching}
              onPrevious={() => updateSearch({ page: Math.max(1, page - 1) })}
              onNext={() => updateSearch({ page: page + 1 })}
            />
          </>
        )}
      </Panel>

      {insights && campaignId !== 'all' ? (
        <LeadsInsightsCollapsible insights={insights} campaignId={campaignId} />
      ) : null}

      {selectedLeadId ? (
        <LeadDetailPanel
          leadId={selectedLeadId}
          agentOptions={agentOptionsForLead(
            leads.find((l) => l.id === selectedLeadId) ?? {
              campaignId: campaignId === 'all' ? null : campaignId,
            },
            agentOptions,
            campaignsQuery.data,
          )}
          onClose={() => updateSearch({ lead: undefined })}
        />
      ) : null}

      <AlertDialog
        open={Boolean(pendingAction)}
        onOpenChange={(open) => !open && setPendingAction(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {pendingAction?.type === 'delete'
                ? pendingAction.ids.length > 1
                  ? `Supprimer ${pendingAction.ids.length} leads ?`
                  : 'Supprimer ce lead ?'
                : pendingAction?.type === 'archive'
                  ? pendingAction.ids.length > 1
                    ? `Archiver ${pendingAction.ids.length} leads ?`
                    : 'Archiver ce lead ?'
                  : pendingAction && pendingAction.ids.length > 1
                    ? `Restaurer ${pendingAction.ids.length} leads ?`
                    : 'Restaurer ce lead ?'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {pendingAction?.type === 'delete' ? (
                <>
                  {pendingAction.ids.length > 1
                    ? `${pendingAction.ids.length} leads et leurs soumissions associées seront définitivement supprimés.`
                    : `« ${pendingAction.name} » sera définitivement supprimé avec sa soumission associée.`}{' '}
                  Cette action est irréversible.
                </>
              ) : pendingAction?.type === 'archive' ? (
                <>
                  {pendingAction.ids.length > 1
                    ? `${pendingAction.ids.length} leads seront retirés de la vue active.`
                    : `« ${pendingAction.name} » sera retiré de la vue active.`}{' '}
                  Vous pourrez les restaurer depuis le filtre « Archivé ».
                </>
              ) : pendingAction ? (
                <>
                  {pendingAction.ids.length > 1
                    ? `${pendingAction.ids.length} leads seront remis dans le pipeline avec le statut Nouveau.`
                    : `« ${pendingAction.name} » sera remis dans le pipeline avec le statut Nouveau.`}
                </>
              ) : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={(event) => {
                event.preventDefault()
                confirmPendingAction()
              }}
              disabled={
                deleteLeadMutation.isPending ||
                bulkDeleteMutation.isPending ||
                updateStatusMutation.isPending ||
                bulkStatusMutation.isPending
              }
              className={
                pendingAction?.type === 'delete'
                  ? 'bg-destructive hover:bg-destructive/90 focus-visible:shadow-[0_0_0_3px_rgba(220,38,38,0.2)]'
                  : undefined
              }
            >
              {pendingAction?.type === 'delete'
                ? 'Supprimer'
                : pendingAction?.type === 'archive'
                  ? 'Archiver'
                  : 'Restaurer'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
