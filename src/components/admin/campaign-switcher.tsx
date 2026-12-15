'use client'

import {
  Add01Icon,
  Cancel01Icon,
  Search01Icon,
  Tick02Icon,
  UnfoldMoreIcon,
} from '@hugeicons/core-free-icons'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Popover as PopoverPrimitive } from 'radix-ui'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'

import { Button, Icon } from '#/components/ui'
import { cn } from '#/lib/utils'
import { orpc } from '#/orpc/client'

export type SwitcherCampaign = {
  id: string
  name: string
  shortName: string
  utmCampaign?: string
  metrics?: {
    totalLeads: number
    agedLeads: number
    formsCount: number
  }
}

const fieldClass =
  'h-9 w-full rounded-[0.625rem] border border-[var(--field-border)] bg-[var(--field-background)] px-3 text-[13px] text-[var(--field-foreground)] placeholder:text-[var(--field-placeholder)] focus:border-[var(--focus)] focus:outline-none'

export function CampaignSwitcher({
  campaigns,
  activeCampaignId,
  onSelect,
  variant = 'pill',
  className,
}: {
  campaigns: SwitcherCampaign[]
  activeCampaignId: string | null
  onSelect: (campaignId: string) => void
  /** `rail`: flat header for the sidebar. `pill`: compact control for the main frame. */
  variant?: 'rail' | 'pill'
  className?: string
}) {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [shortName, setShortName] = useState('')

  const activeCampaign = campaigns.find((c) => c.id === activeCampaignId)
  const activeHasAlert = (activeCampaign?.metrics?.agedLeads ?? 0) > 0

  const needle = query.trim().toLowerCase()
  const filtered = useMemo(() => {
    if (!needle) return campaigns
    return campaigns.filter((c) =>
      `${c.shortName} ${c.name} ${c.id} ${c.utmCampaign ?? ''}`.toLowerCase().includes(needle),
    )
  }, [campaigns, needle])

  const createMutation = useMutation(
    orpc.campaigns.create.mutationOptions({
      onSuccess: async (campaign) => {
        await queryClient.invalidateQueries({ queryKey: orpc.campaigns.list.key() })
        toast.success(`Campagne « ${campaign.shortName} » créée`, {
          description: 'Ajoutez les agents et le WhatsApp dans Paramètres.',
        })
        reset(false)
        onSelect(campaign.id)
      },
    }),
  )

  function reset(nextOpen: boolean) {
    setOpen(nextOpen)
    setQuery('')
    setCreating(false)
    setName('')
    setShortName('')
    createMutation.reset()
  }

  function handleSelect(id: string) {
    reset(false)
    onSelect(id)
  }

  function submitCreate() {
    if (name.trim().length < 2 || createMutation.isPending) return
    createMutation.mutate({ name: name.trim(), shortName: shortName.trim() || undefined })
  }

  const dot = (
    <span
      className={cn(
        'size-1.5 shrink-0 rounded-full',
        activeHasAlert ? 'bg-[var(--danger)]' : 'bg-[var(--warning)]',
      )}
      aria-hidden
    />
  )

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={reset}>
      <PopoverPrimitive.Trigger asChild>
        {variant === 'rail' ? (
          <button
            type="button"
            aria-label="Changer de campagne"
            className={cn(
              'group flex w-full items-center gap-2.5 rounded-[0.75rem] px-2.5 py-2 text-left text-[var(--foreground)] transition-colors duration-150 hover:bg-[var(--default)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--focus)]',
              open && 'bg-[var(--default)]',
              className,
            )}
          >
            {dot}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[0.9375rem] leading-tight font-semibold tracking-[-0.01em]">
                {activeCampaign?.shortName ?? 'Choisir une campagne'}
              </span>
              {activeCampaign && activeCampaign.name !== activeCampaign.shortName ? (
                <span className="mt-0.5 block truncate text-xs text-[var(--muted)]">
                  {activeCampaign.name}
                </span>
              ) : null}
            </span>
            <Icon
              icon={UnfoldMoreIcon}
              size={15}
              className="shrink-0 text-[var(--muted)] transition-colors group-hover:text-[var(--foreground)]"
            />
          </button>
        ) : (
          <button
            type="button"
            aria-label="Changer de campagne"
            className={cn(
              'group inline-flex h-8 max-w-[16rem] min-w-0 items-center gap-2 rounded-full px-3 text-[13px] font-semibold text-[var(--foreground)] transition-colors duration-150 hover:bg-[var(--default)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--focus)]',
              open && 'bg-[var(--default)]',
              className,
            )}
          >
            {dot}
            <span className="truncate">{activeCampaign?.shortName ?? 'Choisir une campagne'}</span>
            <Icon icon={UnfoldMoreIcon} size={14} className="shrink-0 text-[var(--muted)]" />
          </button>
        )}
      </PopoverPrimitive.Trigger>

      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          sideOffset={6}
          className="admin-on-ink admin-popover z-50 w-[min(92vw,19rem)] overflow-hidden rounded-[0.875rem] border border-[var(--separator)] p-1 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0"
        >
          {creating ? (
            <form
              className="space-y-2.5 p-2"
              onSubmit={(event) => {
                event.preventDefault()
                submitCreate()
              }}
              onKeyDown={(event) => {
                if (event.key === 'Escape') {
                  event.preventDefault()
                  setCreating(false)
                }
              }}
            >
              <p className="text-[13px] font-semibold">Nouvelle campagne</p>
              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nom complet (ex: IPO Orabank Togo)"
                aria-label="Nom de la campagne"
                maxLength={120}
                className={fieldClass}
              />
              <input
                value={shortName}
                onChange={(e) => setShortName(e.target.value)}
                placeholder="Nom court (facultatif)"
                aria-label="Nom court de la campagne"
                maxLength={40}
                className={fieldClass}
              />
              {createMutation.error ? (
                <p role="alert" className="text-xs text-[#f2a39a]">
                  {createMutation.error instanceof Error
                    ? createMutation.error.message
                    : 'Création impossible. Réessayez.'}
                </p>
              ) : null}
              <div className="flex items-center justify-end gap-1.5 pt-0.5">
                <button
                  type="button"
                  onClick={() => setCreating(false)}
                  className="h-8 rounded-full px-3 text-[13px] font-medium text-[var(--muted)] transition-colors hover:bg-[var(--default)] hover:text-[var(--foreground)]"
                >
                  Annuler
                </button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={name.trim().length < 2 || createMutation.isPending}
                >
                  {createMutation.isPending ? 'Création…' : 'Créer'}
                </Button>
              </div>
            </form>
          ) : (
            <>
              <div className="flex items-center border-b border-[var(--separator)] px-2 pb-1">
                <Icon icon={Search01Icon} size={14} className="text-[var(--muted)]" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Rechercher une campagne…"
                  aria-label="Rechercher une campagne"
                  autoFocus
                  className="h-8 w-full bg-transparent px-2 text-[13px] text-[var(--field-foreground)] placeholder:text-[var(--field-placeholder)] focus:outline-none"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="rounded-[0.5rem] p-1 text-[var(--muted)] hover:bg-[var(--default)] hover:text-[var(--foreground)]"
                    aria-label="Effacer la recherche"
                  >
                    <Icon icon={Cancel01Icon} size={12} strokeWidth={2} />
                  </button>
                ) : null}
              </div>

              <div className="max-h-72 overflow-y-auto py-1">
                {filtered.length === 0 ? (
                  <p className="px-3 py-6 text-center text-xs text-[var(--muted)]">
                    Aucune campagne pour « {query} »
                  </p>
                ) : (
                  <ul className="space-y-0.5">
                    {filtered.map((campaign) => {
                      const selected = campaign.id === activeCampaignId
                      const aged = campaign.metrics?.agedLeads ?? 0
                      const totalLeads = campaign.metrics?.totalLeads ?? 0
                      return (
                        <li key={campaign.id}>
                          <button
                            type="button"
                            onClick={() => handleSelect(campaign.id)}
                            className={cn(
                              'flex w-full items-center gap-2.5 rounded-[0.625rem] px-2 py-1.5 text-left transition-colors',
                              selected ? 'bg-[var(--default)]' : 'hover:bg-[var(--default)]',
                            )}
                          >
                            <span
                              className={cn(
                                'size-1.5 shrink-0 rounded-full',
                                aged > 0 ? 'bg-[var(--danger)]' : 'bg-[var(--warning)]',
                              )}
                              aria-hidden
                            />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-[13px] leading-tight font-medium">
                                {campaign.shortName}
                              </span>
                              <span className="mt-0.5 block truncate text-[11px] text-[var(--muted)] tabular-nums">
                                {totalLeads} lead{totalLeads > 1 ? 's' : ''}
                                {aged > 0 ? ` · ${aged} en retard` : ''}
                              </span>
                            </span>
                            {selected ? <Icon icon={Tick02Icon} size={14} strokeWidth={2} /> : null}
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>

              <div className="border-t border-[var(--separator)] pt-1">
                <button
                  type="button"
                  onClick={() => setCreating(true)}
                  className="flex w-full items-center gap-2 rounded-[0.625rem] px-2 py-1.5 text-left text-[13px] font-medium text-[var(--muted)] transition-colors hover:bg-[var(--default)] hover:text-[var(--foreground)]"
                >
                  <Icon icon={Add01Icon} size={14} />
                  Nouvelle campagne
                </button>
              </div>
            </>
          )}
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}
