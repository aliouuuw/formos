'use client'

import type { ReactNode } from 'react'
import { useState } from 'react'
import {
  Archive02Icon,
  ArrowDown01Icon,
  Cancel01Icon,
  Delete02Icon,
  Download01Icon,
  FileDownloadIcon,
  MoreHorizontalIcon,
  RotateLeft01Icon,
  SlidersHorizontalIcon,
  Task01Icon,
  UserSettings01Icon,
} from '@hugeicons/core-free-icons'

import type { LeadStatus } from '#/lib/form-types'
import type { LeadListSort } from '#/lib/lead-admin'
import {
  agingLabel,
  deadlinesForLead,
  duplicateMatchLabel,
  getLeadAging,
  LEAD_LIST_SORTS,
} from '#/lib/lead-admin'
import { isBulletinFormSlug } from '#/lib/ipo-bulletin'
import { LEAD_PIPELINE_STATUSES, LEAD_STATUS_LABELS } from '#/lib/lead-status'
import { adviserLabel } from '#/lib/leads'
import { AdminSelect } from '#/components/admin/admin-select'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu'
import { Icon } from '#/components/ui/icon'
import { SearchInput } from '#/components/ui/search-input'
import { SegmentedControl } from '#/components/ui/segmented-control'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table'
import { MastheadFigure } from '#/components/page-header'
import { cn } from '#/lib/utils'

type LeadRow = {
  id: string
  formId: string
  submissionId: string
  name: string | null
  email: string | null
  phone: string | null
  status: string
  intent: string | null
  amountRange: string | null
  preferredChannel: string | null
  assignee: string | null
  utmSource: string | null
  campaignId: string | null
  createdAt: Date | string
  updatedAt: Date | string
  insights: unknown
  form?: {
    id?: string
    title?: string
    slug?: string
    campaignId?: string | null
  } | null
}

const SORT_LABELS: Record<LeadListSort, string> = {
  created_desc: 'Plus récents',
  created_asc: 'Plus anciens',
  updated_desc: 'Dernière màj ↓',
  updated_asc: 'Dernière màj ↑',
}

export function LeadsSummaryBar({
  stats,
  unassignedActive,
  agedActive,
  onUnassigned,
  onAged,
}: {
  stats: {
    total: number
    converted?: number
    subscribed?: number
    conversionRate: number
    unassigned?: number
    aged?: number
  }
  unassignedActive?: boolean
  agedActive?: boolean
  onUnassigned: () => void
  onAged: () => void
}) {
  const converted = stats.converted ?? stats.subscribed ?? 0
  const unassigned = stats.unassigned ?? 0
  const aged = stats.aged ?? 0

  return (
    <>
      <MastheadFigure value={stats.total} label={stats.total === 1 ? 'lead actif' : 'leads actifs'} />
      <MastheadFigure value={converted} label={`convertis · ${stats.conversionRate} %`} />
      <MastheadFigure
        value={aged}
        label="en retard"
        tone={aged > 0 ? 'alert' : undefined}
        onClick={onAged}
        pressed={Boolean(agedActive)}
      />
      <MastheadFigure
        value={unassigned}
        label={unassigned === 1 ? 'non assigné' : 'non assignés'}
        onClick={onUnassigned}
        pressed={Boolean(unassignedActive)}
      />
    </>
  )
}

export function LeadsInsightsCollapsible({
  insights,
  campaignId,
}: {
  insights: {
    amountBuckets: Record<string, number>
    channels: Record<string, number>
    profiles?: Record<string, number>
    accounts?: Record<string, number>
    agents: Record<string, number>
    unassigned: number
  }
  campaignId?: string
}) {
  const hasData =
    Object.keys(insights.amountBuckets).length > 0 ||
    Object.keys(insights.channels).length > 0

  if (!hasData) return null

  return (
    <div className="overflow-hidden rounded-[var(--radius-xl)] border border-border bg-card">
      <details className="group">
        <summary className="cursor-pointer list-none px-5 py-3.5 text-sm font-medium text-everest-green marker:content-none [&::-webkit-details-marker]:hidden">
          <span className="flex items-center justify-between gap-3">
            <span>Répartition campagne</span>
            <span className="text-xs font-normal text-everest-green/60 group-open:hidden">
              Afficher
            </span>
            <span className="hidden text-xs font-normal text-everest-green/60 group-open:inline">
              Masquer
            </span>
          </span>
        </summary>
        <div className="grid gap-px border-t border-everest-green/[0.08] bg-everest-green/[0.07] sm:grid-cols-2 lg:grid-cols-5">
          <InsightBlock title="Montants" entries={insights.amountBuckets} />
          <InsightBlock title="Canaux" entries={insights.channels} />
          <InsightBlock title="Profils" entries={insights.profiles ?? {}} />
          <InsightBlock title="Compte titres" entries={insights.accounts ?? {}} />
          <InsightBlock
            title="Agents"
            entries={{
              ...Object.fromEntries(
                Object.entries(insights.agents).map(([id, count]) => [
                  adviserLabel(id, { campaignId }),
                  count,
                ]),
              ),
              ...(insights.unassigned > 0 ? { 'Non assigné': insights.unassigned } : {}),
            }}
          />
        </div>
      </details>
    </div>
  )
}

function InsightBlock({
  title,
  entries,
}: {
  title: string
  entries: Record<string, number>
}) {
  const rows = Object.entries(entries).sort((a, b) => b[1] - a[1]).slice(0, 5)
  return (
    <div className="bg-card px-4 py-3.5">
      <p className="text-[11px] font-medium text-everest-green/60">{title}</p>
      {rows.length === 0 ? (
        <p className="mt-2 text-sm text-everest-green/40">-</p>
      ) : (
        <ul className="mt-2 space-y-1">
          {rows.map(([label, count]) => (
            <li key={label} className="flex justify-between gap-2 text-sm">
              <span className="truncate text-night-80">{label}</span>
              <span className="shrink-0 font-medium tabular-nums text-gold-cta">{count}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function LeadsToolbar({
  search,
  onSearchChange,
  archived,
  archivedCount = 0,
  onArchivedChange,
  statusFilter,
  onStatusFilterChange,
  assigneeFilter,
  onAssigneeFilterChange,
  assigneeOptions,
  sort,
  onSortChange,
  agedOnly,
  onAgedOnlyChange,
  onResetFilters,
}: {
  search: string
  onSearchChange: (value: string) => void
  archived: boolean
  archivedCount?: number
  onArchivedChange: (archived: boolean) => void
  statusFilter: LeadStatus | 'all'
  onStatusFilterChange: (value: LeadStatus | 'all') => void
  assigneeFilter: string
  onAssigneeFilterChange: (value: string) => void
  assigneeOptions: Array<{ value: string; label: string }>
  sort: LeadListSort
  onSortChange: (value: LeadListSort) => void
  agedOnly: boolean
  onAgedOnlyChange: (value: boolean) => void
  onResetFilters: () => void
}) {
  const [filtersOpen, setFiltersOpen] = useState(false)
  const statusOptions = [
    { value: 'all', label: 'Actifs' },
    ...LEAD_PIPELINE_STATUSES.map((status) => ({
      value: status,
      label: LEAD_STATUS_LABELS[status],
    })),
    { value: 'archived', label: LEAD_STATUS_LABELS.archived },
  ]

  const sortOptions = LEAD_LIST_SORTS.map((value) => ({
    value,
    label: SORT_LABELS[value],
  }))

  const assigneeLabel =
    assigneeOptions.find((o) => o.value === assigneeFilter)?.label ?? assigneeFilter

  const activeFilters: Array<{ key: string; label: string; onClear: () => void }> = []
  if (statusFilter !== 'all' && !archived) {
    activeFilters.push({
      key: 'status',
      label: `Statut: ${LEAD_STATUS_LABELS[statusFilter]}`,
      onClear: () => onStatusFilterChange('all'),
    })
  }
  if (assigneeFilter !== 'all') {
    activeFilters.push({
      key: 'assignee',
      label: `Agent: ${assigneeLabel}`,
      onClear: () => onAssigneeFilterChange('all'),
    })
  }
  if (agedOnly) {
    activeFilters.push({
      key: 'sla',
      label: 'Délais dépassés',
      onClear: () => onAgedOnlyChange(false),
    })
  }

  if (sort !== 'created_desc') {
    activeFilters.push({
      key: 'sort',
      label: `Tri: ${SORT_LABELS[sort]}`,
      onClear: () => onSortChange('created_desc'),
    })
  }

  return (
    <div className="border-b border-[var(--separator)]">
      <div className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
        <LeadViewSegment
          archived={archived}
          archivedCount={archivedCount}
          onChange={onArchivedChange}
        />

        <SearchInput
          value={search}
          onValueChange={onSearchChange}
          placeholder="Nom, e-mail ou téléphone…"
          aria-label="Rechercher un lead"
          className="order-last basis-full sm:order-none sm:min-w-48 sm:flex-1 sm:max-w-sm"
        />
        <Button
          type="button"
          size="sm"
          variant={filtersOpen ? 'default' : 'secondary'}
          className="ml-auto"
          aria-expanded={filtersOpen}
          aria-controls="lead-filters"
          onClick={() => setFiltersOpen((open) => !open)}
        >
          <Icon icon={SlidersHorizontalIcon} size={15} />
          Filtres{activeFilters.length > 0 ? ` (${activeFilters.length})` : ''}
        </Button>
      </div>

      <div id="lead-filters" hidden={!filtersOpen} className="gap-3 border-t border-[var(--separator)] bg-[var(--surface-secondary)] px-4 py-3 not-hidden:grid sm:grid-cols-2 sm:px-6 lg:grid-cols-[1fr_1fr_1fr_auto]">
        <FilterField label="Statut" htmlFor="lead-filter-status">
          <AdminSelect
            id="lead-filter-status"
            value={statusFilter}
            onValueChange={(v) => onStatusFilterChange(v as LeadStatus | 'all')}
            options={statusOptions}
            triggerClassName="w-full min-w-0"
          />
        </FilterField>

        <FilterField label="Agent" htmlFor="lead-filter-agent">
          <AdminSelect
            id="lead-filter-agent"
            value={assigneeFilter}
            onValueChange={onAssigneeFilterChange}
            options={assigneeOptions}
            triggerClassName="w-full min-w-0"
          />
        </FilterField>

        <FilterField label="Trier par" htmlFor="lead-filter-sort">
          <AdminSelect
            id="lead-filter-sort"
            value={sort}
            onValueChange={(v) => onSortChange(v as LeadListSort)}
            options={sortOptions}
            triggerClassName="w-full min-w-0"
          />
        </FilterField>

        <FilterField label="Délais" htmlFor="lead-filter-overdue">
          <label
            htmlFor="lead-filter-overdue"
            className={cn(
              'flex h-9 cursor-pointer items-center gap-2.5 rounded-xl border px-3 text-sm transition-colors',
              agedOnly
                ? 'border-everest-green/35 bg-everest-green/[0.06] text-everest-green'
                : 'border-everest-green/15 bg-card text-foreground hover:border-everest-green/25',
            )}
          >
            <input
              id="lead-filter-overdue"
              type="checkbox"
              checked={agedOnly}
              disabled={archived}
              onChange={(e) => onAgedOnlyChange(e.target.checked)}
              className="size-3.5 shrink-0 accent-[var(--everest-green)]"
            />
            <span className="font-medium">Délais dépassés</span>
          </label>
        </FilterField>
      </div>

      {activeFilters.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 px-4 pb-3 sm:px-6">
          {activeFilters.map((filter) => (
            <button
              key={filter.key}
              type="button"
              onClick={filter.onClear}
              className="inline-flex items-center gap-1.5 rounded-full border border-everest-green/15 bg-card px-2.5 py-1 text-xs font-medium text-everest-green transition-colors hover:border-everest-green/35 hover:bg-everest-green/[0.04]"
            >
              {filter.label}
              <span aria-hidden className="text-muted-foreground">
                ×
              </span>
              <span className="sr-only">Retirer</span>
            </button>
          ))}
          <Button type="button" size="sm" variant="ghost" onClick={onResetFilters}>
            Réinitialiser
          </Button>
        </div>
      ) : null}
    </div>
  )
}

function FilterField({
  label,
  htmlFor,
  children,
}: {
  label: string
  htmlFor: string
  children: ReactNode
}) {
  return (
    <div className="min-w-0 space-y-1">
      <label htmlFor={htmlFor} className="block text-[11px] font-medium text-everest-green/60">
        {label}
      </label>
      {children}
    </div>
  )
}

export function LeadsBulkBar({
  selectedCount,
  pageCount,
  allPageSelected,
  statusOptions,
  agentOptions,
  archivedView,
  busy,
  onTogglePage,
  onClear,
  onBulkStatus,
  onBulkAssignee,
  onExportSelected,
  onArchiveSelected,
  onRestoreSelected,
  onDeleteSelected,
}: {
  selectedCount: number
  pageCount: number
  allPageSelected: boolean
  statusOptions: Array<{ value: string; label: string }>
  agentOptions: Array<{ value: string; label: string }>
  archivedView: boolean
  busy: boolean
  onTogglePage: () => void
  onClear: () => void
  onBulkStatus: (status: LeadStatus) => void
  onBulkAssignee: (assignee: string) => void
  onExportSelected: () => void
  onArchiveSelected: () => void
  onRestoreSelected: () => void
  onDeleteSelected: () => void
}) {
  if (selectedCount === 0) return null

  return (
    <div
      className="flex min-h-14 flex-wrap items-center justify-between gap-3 border-b border-everest-green/15 bg-everest-green/[0.05] px-4 py-2.5 sm:px-6"
      role="toolbar"
      aria-label="Actions groupées"
    >
      <div className="flex min-w-0 items-center gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-everest-green">
          <input
            type="checkbox"
            checked={allPageSelected}
            ref={(el) => {
              if (el) el.indeterminate = selectedCount > 0 && !allPageSelected
            }}
            onChange={onTogglePage}
            className="size-3.5 accent-everest-green"
            aria-label={
              allPageSelected
                ? 'Désélectionner la page'
                : 'Sélectionner toute la page'
            }
          />
          <span>
            <strong className="font-semibold tabular-nums">{selectedCount}</strong>{' '}
            sélectionné{selectedCount > 1 ? 's' : ''}
            {pageCount > 0 ? (
              <span className="hidden font-normal text-everest-green/60 sm:inline">
                {' '}sur {pageCount} dans cette page
              </span>
            ) : null}
          </span>
        </label>
        <Button
          type="button"
          size="icon"
          variant="ghost"
          disabled={busy}
          onClick={onClear}
          className="size-8 text-everest-green/60 hover:text-everest-green"
          aria-label="Tout désélectionner"
          title="Tout désélectionner"
        >
          <Icon icon={Cancel01Icon} size={16} />
        </Button>
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" size="sm" variant="everest" disabled={busy}>
            {busy ? 'Traitement…' : 'Actions groupées'}
            <Icon icon={ArrowDown01Icon} size={14} />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-60">
          <DropdownMenuLabel>
            Appliquer à {selectedCount} lead{selectedCount > 1 ? 's' : ''}
          </DropdownMenuLabel>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <Icon icon={Task01Icon} size={16} />
              Changer le statut
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="min-w-48">
              {statusOptions.map((option) => (
                <DropdownMenuItem
                  key={option.value}
                  onClick={() => onBulkStatus(option.value as LeadStatus)}
                >
                  {option.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuSub>
            <DropdownMenuSubTrigger>
              <Icon icon={UserSettings01Icon} size={16} />
              Assigner un agent
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="min-w-52">
              {agentOptions
                .filter((option) => option.value)
                .map((option) => (
                  <DropdownMenuItem
                    key={option.value}
                    onClick={() => onBulkAssignee(option.value)}
                  >
                    {option.label}
                  </DropdownMenuItem>
                ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => onBulkAssignee('')}>
                Retirer l’agent
              </DropdownMenuItem>
            </DropdownMenuSubContent>
          </DropdownMenuSub>
          <DropdownMenuItem onClick={onExportSelected}>
            <Icon icon={Download01Icon} size={16} />
            Exporter la sélection en CSV
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {archivedView ? (
            <DropdownMenuItem onClick={onRestoreSelected}>
              <Icon icon={RotateLeft01Icon} size={16} />
              Restaurer la sélection
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onClick={onArchiveSelected}>
              <Icon icon={Archive02Icon} size={16} />
              Archiver la sélection
            </DropdownMenuItem>
          )}
          <DropdownMenuItem variant="destructive" onClick={onDeleteSelected}>
            <Icon icon={Delete02Icon} size={16} />
            Supprimer la sélection
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

export function LeadsTable({
  leads,
  intentLabels,
  campaignLabel,
  agentOptions,
  campaigns,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  onOpen,
  onStatusChange,
  onAssigneeChange,
  onExportCsv,
  onDownloadPdf,
  onArchive,
  onRestore,
  onDelete,
  celebrateId,
}: {
  leads: LeadRow[]
  intentLabels: Map<string, string>
  campaignLabel: (lead: LeadRow) => string | undefined
  agentOptions: Array<{ value: string; label: string }>
  campaigns?: Array<{
    id: string
    forms: Array<{ slug: string }>
    agentOptions: Array<{ value: string; label: string }>
    newLeadDeadlineHours?: number
    contactedLeadDeadlineHours?: number
  }>
  selectedIds: Set<string>
  onToggleSelect: (id: string) => void
  onToggleSelectAll: () => void
  onOpen: (id: string) => void
  onStatusChange: (id: string, status: LeadStatus) => void
  onAssigneeChange: (id: string, assignee: string) => void
  onExportCsv: (id: string) => void
  onDownloadPdf: (lead: LeadRow) => void
  onArchive: (id: string) => void
  onRestore: (id: string) => void
  onDelete: (id: string) => void
  /** Lead that just became a conversion: its row takes the gold wash once. */
  celebrateId?: string | null
}) {
  const statusOptions = LEAD_PIPELINE_STATUSES.map((status) => ({
    value: status,
    label: LEAD_STATUS_LABELS[status],
  }))

  const allSelected = leads.length > 0 && leads.every((l) => selectedIds.has(l.id))
  const someSelected = leads.some((l) => selectedIds.has(l.id))

  return (
    <Table role="table" className="max-md:block md:table-fixed" aria-label="Liste des leads">
      <TableHeader role="rowgroup" className="max-md:block">
        <TableRow role="row" className="hover:bg-transparent max-md:block">
          <TableHead role="columnheader" className="w-10 px-4 max-md:flex max-md:w-full max-md:items-center max-md:gap-2">
            <input
              type="checkbox"
              checked={allSelected}
              ref={(el) => {
                if (el) el.indeterminate = someSelected && !allSelected
              }}
              onChange={onToggleSelectAll}
              className="size-3.5 accent-[var(--everest-green)]"
              aria-label="Sélectionner toute la page"
            />
            <span className="md:sr-only">Sélectionner la page</span>
          </TableHead>
          <TableHead role="columnheader" className="px-4 max-md:sr-only">Lead</TableHead>
          <TableHead role="columnheader" className="w-[18%] max-md:sr-only">Montant</TableHead>
          <TableHead role="columnheader" className="w-[18%] max-md:sr-only">Statut</TableHead>
          <TableHead role="columnheader" className="w-[21%] max-md:sr-only">Agent</TableHead>
          <TableHead role="columnheader" className="w-14 text-right max-md:sr-only"><span className="sr-only">Actions</span></TableHead>
        </TableRow>
      </TableHeader>
      <TableBody role="rowgroup" className="max-md:block">
        {leads.map((lead) => {
          const campaign = campaignLabel(lead)
          const insightsJson = lead.insights as
            | {
                city?: string
                extras?: Record<string, string>
                duplicateOfLeadId?: string
                duplicateMatch?: 'email' | 'phone'
              }
            | null
            | undefined
          const duplicateLabel = duplicateMatchLabel(insightsJson)
          const deadlines = deadlinesForLead(lead, campaigns)
          const aging = getLeadAging(lead, deadlines)
          const intent = lead.intent ? (intentLabels.get(lead.intent) ?? lead.intent) : null
          const options = agentOptionsForLead(lead, agentOptions, campaigns)
          const isSelected = selectedIds.has(lead.id)
          const isArchived = lead.status === 'archived'
          const canDownloadPdf = isBulletinFormSlug(lead.form?.slug ?? '')
          const name = lead.name ?? lead.email ?? 'Lead anonyme'
          const email = lead.email !== name ? lead.email : null

          return (
            <TableRow
              key={lead.id}
              role="row"
              className="max-md:grid max-md:grid-cols-[auto_minmax(0,1fr)_minmax(0,1fr)_auto] max-md:gap-x-2 max-md:px-4 max-md:py-3"
              data-state={isSelected ? 'selected' : undefined}
              data-celebrate={celebrateId === lead.id ? '' : undefined}
            >
              <TableCell role="cell" className="px-4 align-top max-md:col-start-1 max-md:row-start-1 max-md:px-0 md:py-4">
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => onToggleSelect(lead.id)}
                  onClick={(e) => e.stopPropagation()}
                  className="mt-1 size-3.5 accent-[var(--everest-green)]"
                  aria-label={`Sélectionner ${lead.name ?? lead.email ?? 'lead'}`}
                />
              </TableCell>
              <TableCell role="cell" className="min-w-0 px-4 align-top whitespace-normal max-md:col-span-2 max-md:col-start-2 max-md:row-start-1 max-md:px-0 md:py-4">
                <button type="button" className="text-left font-semibold wrap-anywhere text-foreground underline-offset-4 hover:underline" onClick={() => onOpen(lead.id)}>
                  {name}
                </button>
                {email || lead.phone ? (
                  <p className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-muted-foreground">
                    {email ? <span className="min-w-0 wrap-anywhere">{email}</span> : null}
                    {lead.phone ? <span className="tabular-nums">{lead.phone}</span> : null}
                  </p>
                ) : null}
                <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                  {campaign ? `${campaign} · ` : ''}
                  {new Date(lead.createdAt).toLocaleString('fr-FR', {
                    day: '2-digit',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                  {insightsJson?.city ? ` · ${insightsJson.city}` : ''}
                </p>
                {(aging && !isArchived) || duplicateLabel || intent ? (
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    {aging && !isArchived ? (
                      <Badge variant="mauve" className="normal-case tracking-normal">
                        {agingLabel(aging, deadlines)}
                      </Badge>
                    ) : null}
                    {duplicateLabel ? (
                      <Badge variant="outline" className="normal-case tracking-normal">
                        {duplicateLabel}
                      </Badge>
                    ) : null}
                    {intent ? <span className="py-0.5 text-xs text-muted-foreground">{intent}</span> : null}
                  </div>
                ) : null}
              </TableCell>
              <TableCell role="cell" className="align-top whitespace-normal max-md:col-span-2 max-md:col-start-2 max-md:row-start-2 max-md:px-0 max-md:py-1 md:py-4">
                {lead.amountRange ? <><span className="text-xs text-muted-foreground md:sr-only">Montant: </span>{lead.amountRange}</> : <span className="hidden text-muted-foreground md:inline">-</span>}
              </TableCell>
              <TableCell role="cell" className="min-w-0 align-top max-md:col-start-2 max-md:row-start-3 max-md:px-0 md:py-4">
                {isArchived ? (
                  <span className="text-sm text-muted-foreground">Archivé</span>
                ) : (
                  <AdminSelect
                    aria-label={`Statut de ${name}`}
                    triggerClassName="w-full min-w-0"
                    value={lead.status}
                    onValueChange={(status) => onStatusChange(lead.id, status as LeadStatus)}
                    options={statusOptions}
                  />
                )}
              </TableCell>
              <TableCell role="cell" className="min-w-0 align-top max-md:col-span-2 max-md:col-start-3 max-md:row-start-3 max-md:px-0 md:py-4">
                <AdminSelect
                  aria-label={`Agent de ${name}`}
                  triggerClassName="w-full min-w-0"
                  value={lead.assignee ?? ''}
                  onValueChange={(assignee) => onAssigneeChange(lead.id, assignee)}
                  options={options}
                />
              </TableCell>
              <TableCell role="cell" className="text-right align-top max-md:col-start-4 max-md:row-start-1 max-md:p-0 md:py-4">
                <LeadActionsMenu
                  name={name}
                  canDownloadPdf={canDownloadPdf}
                  isArchived={isArchived}
                  onDownloadPdf={() => onDownloadPdf(lead)}
                  onExportCsv={() => onExportCsv(lead.id)}
                  onArchive={() => onArchive(lead.id)}
                  onRestore={() => onRestore(lead.id)}
                  onDelete={() => onDelete(lead.id)}
                />
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}

function LeadActionsMenu({
  name,
  canDownloadPdf,
  isArchived,
  onDownloadPdf,
  onExportCsv,
  onArchive,
  onRestore,
  onDelete,
}: {
  name: string
  canDownloadPdf: boolean
  isArchived: boolean
  onDownloadPdf: () => void
  onExportCsv: () => void
  onArchive: () => void
  onRestore: () => void
  onDelete: () => void
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={`Actions pour ${name}`}>
          <Icon icon={MoreHorizontalIcon} size={16} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52">
        {canDownloadPdf ? (
          <DropdownMenuItem onClick={onDownloadPdf}>
            <Icon icon={FileDownloadIcon} size={16} />
            Télécharger le PDF
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuItem onClick={onExportCsv}>
          <Icon icon={Download01Icon} size={16} />
          Exporter CSV
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {isArchived ? (
          <DropdownMenuItem onClick={onRestore}>
            <Icon icon={RotateLeft01Icon} size={16} />
            Restaurer
          </DropdownMenuItem>
        ) : (
          <DropdownMenuItem onClick={onArchive}>
            <Icon icon={Archive02Icon} size={16} />
            Archiver
          </DropdownMenuItem>
        )}
        <DropdownMenuItem variant="destructive" onClick={onDelete}>
          <Icon icon={Delete02Icon} size={16} />
          Supprimer
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function agentOptionsForLead(
  lead: {
    campaignId?: string | null
    form?: { slug?: string; campaignId?: string | null } | null
  },
  fallback: Array<{ value: string; label: string }>,
  campaigns?: Array<{
    id: string
    forms: Array<{ slug: string }>
    agentOptions: Array<{ value: string; label: string }>
  }>,
) {
  const campaignId = lead.campaignId ?? lead.form?.campaignId
  if (campaignId && campaigns) {
    const match = campaigns.find((c) => c.id === campaignId)
    if (match) return match.agentOptions
  }
  if (lead.form?.slug && campaigns) {
    const match = campaigns.find((c) => c.forms.some((f) => f.slug === lead.form?.slug))
    if (match) return match.agentOptions
  }
  return fallback
}

export function LeadsPagination({
  page,
  pageSize,
  total,
  hasMore,
  isFetching,
  onPrevious,
  onNext,
}: {
  page: number
  pageSize: number
  total: number
  hasMore: boolean
  isFetching: boolean
  onPrevious: () => void
  onNext: () => void
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-everest-green/[0.07] px-4 py-3 text-sm text-everest-green/60 sm:px-6">
      <p className="tabular-nums">
        {total === 0
          ? 'Aucun résultat'
          : `${(page - 1) * pageSize + 1}-${Math.min(page * pageSize, total)} sur ${total}`}
      </p>
      <div className="flex gap-2">
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={page <= 1 || isFetching}
          onClick={onPrevious}
        >
          Précédent
        </Button>
        <Button
          type="button"
          size="sm"
          variant="secondary"
          disabled={!hasMore || isFetching}
          onClick={onNext}
        >
          Suivant
        </Button>
      </div>
    </div>
  )
}

export function LeadViewSegment({
  archived,
  archivedCount = 0,
  onChange,
}: {
  archived: boolean
  archivedCount?: number
  onChange: (archived: boolean) => void
}) {
  return (
    <SegmentedControl
      label="Vue des leads"
      value={archived ? 'archived' : 'active'}
      onValueChange={(value) => onChange(value === 'archived')}
      items={[
        { value: 'active', label: 'Actifs' },
        { value: 'archived', label: 'Archivés', count: archivedCount },
      ]}
    />
  )
}
