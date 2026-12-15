'use client'

import {
  Menu01Icon,
  Note01Icon,
  Settings02Icon,
  SidebarLeftIcon,
  UserGroupIcon,
} from '@hugeicons/core-free-icons'
import { Link, useNavigate, useRouterState } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

import { CampaignSwitcher, type SwitcherCampaign } from '#/components/admin/campaign-switcher'
import BetterAuthHeader from '#/integrations/better-auth/header-user'
import { Icon } from '#/components/ui'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '#/components/ui/sheet'
import { cn } from '#/lib/utils'
import { orpc } from '#/orpc/client'

const CAMPAIGN_KEY = 'formos-campaign'
const COLLAPSED_KEY = 'formos-rail-collapsed'

const isFormsIndex = (pathname: string) => pathname === '/admin' || pathname === '/admin/'
const isFormsPath = (pathname: string) => isFormsIndex(pathname) || pathname.startsWith('/admin/forms/')
/** Pages whose content is filtered by `?campaign=`. They always carry one. */
const needsCampaign = (pathname: string) =>
  isFormsIndex(pathname) ||
  pathname.startsWith('/admin/leads') ||
  pathname.startsWith('/admin/parametres')

export type CampaignScope = {
  campaigns: SwitcherCampaign[]
  activeCampaignId: string | null
  select: (campaignId: string) => void
}

/**
 * One campaign is always in scope: the URL wins, then the last one used,
 * then the first. Call once, in the shell.
 */
export function useCampaignScope(pathname: string): CampaignScope {
  const navigate = useNavigate()
  const search = useRouterState({
    select: (state) => (state.location.search as Record<string, unknown>) ?? {},
  })
  const campaignsQuery = useQuery(orpc.campaigns.list.queryOptions({ input: undefined }))
  const campaigns = campaignsQuery.data ?? []
  const [remembered, setRemembered] = useState<string | null>(null)

  useEffect(() => setRemembered(window.localStorage.getItem(CAMPAIGN_KEY)), [])

  const urlId =
    typeof search.campaign === 'string' && search.campaign && search.campaign !== 'all'
      ? search.campaign
      : null
  const fallback =
    campaigns.find((c) => c.id === remembered)?.id ?? campaigns[0]?.id ?? null
  const activeCampaignId = urlId ?? fallback

  useEffect(() => {
    if (urlId) window.localStorage.setItem(CAMPAIGN_KEY, urlId)
  }, [urlId])

  useEffect(() => {
    if (urlId || !fallback || !needsCampaign(pathname)) return
    void navigate({
      to: '.',
      search: (prev: Record<string, unknown>) => ({ ...prev, campaign: fallback }),
      replace: true,
    } as never)
  }, [fallback, navigate, pathname, urlId])

  function select(campaign: string) {
    if (pathname.startsWith('/admin/parametres')) {
      void navigate({ to: '/admin/parametres', search: { campaign } })
    } else if (isFormsIndex(pathname)) {
      void navigate({ to: '/admin', search: (prev) => ({ ...prev, campaign }) })
    } else {
      void navigate({
        to: '/admin/leads',
        search: (prev) => ({ ...prev, campaign, page: undefined, lead: undefined }),
      })
    }
  }

  return { campaigns, activeCampaignId, select }
}

/** Collapsed rail state, kept per browser. ⌘B / Ctrl+B toggles it. */
export function useRailCollapsed() {
  const [collapsed, setCollapsed] = useState(false)

  // ponytail: read after mount, so a collapsed rail renders expanded for one
  // frame on load. Upgrade path: a cookie read during SSR, as shadcn does.
  useEffect(() => setCollapsed(window.localStorage.getItem(COLLAPSED_KEY) === '1'), [])

  function toggle() {
    setCollapsed((prev) => {
      window.localStorage.setItem(COLLAPSED_KEY, prev ? '0' : '1')
      return !prev
    })
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== 'b' || !(event.metaKey || event.ctrlKey)) return
      const target = event.target as HTMLElement | null
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return
      event.preventDefault()
      toggle()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return { collapsed, toggle }
}

function FormosMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="shrink-0" aria-hidden>
      <path
        d="M3.5 18.5L10.2 6.2a1.1 1.1 0 0 1 1.92 0l2.68 4.88 1.95-3.1a1 1 0 0 1 1.72.05L21 18.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M14.8 11.08L12.1 15.8" stroke="#B68A3E" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

function RailBody({
  scope,
  pathname,
  collapsed,
  navLabel,
  onNavigate,
}: {
  scope: CampaignScope
  pathname: string
  collapsed: boolean
  navLabel: string
  onNavigate?: () => void
}) {
  const { campaigns, activeCampaignId } = scope
  const campaign = campaigns.find((c) => c.id === activeCampaignId)
  const search = activeCampaignId ? { campaign: activeCampaignId } : {}
  const items = [
    {
      label: 'Leads',
      icon: UserGroupIcon,
      to: '/admin/leads',
      count: campaign?.metrics?.totalLeads,
      active: pathname.startsWith('/admin/leads'),
    },
    {
      label: 'Formulaires',
      icon: Note01Icon,
      to: '/admin',
      count: campaign?.metrics?.formsCount,
      active: isFormsPath(pathname),
    },
    {
      label: 'Paramètres',
      icon: Settings02Icon,
      to: '/admin/parametres',
      count: undefined,
      active: pathname.startsWith('/admin/parametres'),
    },
  ]

  return (
    <div className={cn('flex h-full flex-col pt-5 pb-4', collapsed ? 'items-center px-2' : 'px-3')}>
      <Link
        to="/admin/leads"
        search={search as never}
        onClick={onNavigate}
        aria-label="Formos"
        className={cn(
          'flex items-center gap-2 rounded-[0.625rem] py-1 text-[var(--foreground)] no-underline',
          collapsed ? 'size-9 justify-center' : 'w-fit px-2.5',
        )}
      >
        <FormosMark />
        {collapsed ? null : (
          <span className="text-[0.9375rem] font-semibold tracking-[-0.02em]">Formos</span>
        )}
      </Link>

      {collapsed ? null : (
        <div className="mt-6">
          <CampaignSwitcher
            variant="rail"
            campaigns={campaigns}
            activeCampaignId={activeCampaignId}
            onSelect={(id) => {
              onNavigate?.()
              scope.select(id)
            }}
          />
        </div>
      )}

      <nav
        aria-label={navLabel}
        className={cn('space-y-0.5', collapsed ? 'mt-6 flex flex-col items-center' : 'mt-3')}
      >
        {items.map((item) => (
          <Link
            key={item.label}
            to={item.to as never}
            search={search as never}
            activeOptions={{ exact: item.to === '/admin', includeSearch: false }}
            onClick={onNavigate}
            aria-current={item.active ? 'page' : undefined}
            aria-label={collapsed ? item.label : undefined}
            title={collapsed ? item.label : undefined}
            className={cn(
              'flex items-center rounded-[0.625rem] text-[0.84375rem] no-underline transition-colors duration-150',
              collapsed ? 'size-10 justify-center' : 'h-9 gap-2.5 px-2.5',
              item.active
                ? 'bg-[rgba(250,248,244,0.12)] font-semibold text-[var(--foreground)]'
                : 'font-medium text-[var(--muted)] hover:bg-[var(--default)] hover:text-[var(--foreground)]',
            )}
          >
            <Icon icon={item.icon} size={17} className="shrink-0" />
            {collapsed ? null : (
              <>
                <span className="flex-1">{item.label}</span>
                {item.count != null ? (
                  <span className="text-xs tabular-nums text-[var(--muted)]">{item.count}</span>
                ) : null}
              </>
            )}
          </Link>
        ))}
      </nav>

      <div className={cn('mt-auto', collapsed ? '' : 'w-full')}>
        <BetterAuthHeader compact={collapsed} />
      </div>
    </div>
  )
}

/** Desktop rail (≥1024 px) plus the mobile sheet. The toggle lives on the main frame. */
export function AdminSidebar({
  pathname,
  scope,
  collapsed,
  mobileOpen,
  onMobileOpenChange,
}: {
  pathname: string
  scope: CampaignScope
  collapsed: boolean
  mobileOpen: boolean
  onMobileOpenChange: (open: boolean) => void
}) {
  return (
    <>
      <aside
        className="admin-on-ink admin-rail admin-rail-desktop sticky top-0 z-30 hidden h-dvh shrink-0 overflow-hidden lg:block"
        data-collapsed={collapsed ? '' : undefined}
      >
        <RailBody scope={scope} pathname={pathname} collapsed={collapsed} navLabel="Navigation principale" />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={onMobileOpenChange}>
        <SheetContent side="left" className="admin-on-ink admin-rail w-[min(100vw-2rem,17rem)] gap-0 border-0 p-0">
          <SheetTitle className="sr-only">Formos</SheetTitle>
          <SheetDescription className="sr-only">Navigation et choix de la campagne</SheetDescription>
          <RailBody
            scope={scope}
            pathname={pathname}
            collapsed={false}
            navLabel="Navigation mobile"
            onNavigate={() => onMobileOpenChange(false)}
          />
        </SheetContent>
      </Sheet>
    </>
  )
}

/**
 * Top of the main frame: the rail toggle, and the campaign picker whenever
 * the rail does not show it (collapsed rail, or below 1024 px).
 */
export function AdminFrameBar({
  scope,
  collapsed,
  onToggle,
  onOpenMobile,
}: {
  scope: CampaignScope
  collapsed: boolean
  onToggle: () => void
  onOpenMobile: () => void
}) {
  const toggleClass =
    'inline-flex size-8 items-center justify-center rounded-full text-[var(--muted)] transition-colors hover:bg-[var(--default)] hover:text-[var(--foreground)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--focus)]'

  return (
    <div className="admin-on-ink admin-frame-bar inline-flex max-w-full items-center gap-0.5 rounded-full p-0.5">
      <button type="button" className={cn(toggleClass, 'lg:hidden')} onClick={onOpenMobile} aria-label="Ouvrir la navigation">
        <Icon icon={Menu01Icon} size={17} />
      </button>
      <button
        type="button"
        className={cn(toggleClass, 'hidden lg:inline-flex')}
        onClick={onToggle}
        aria-label={collapsed ? 'Déplier la navigation' : 'Réduire la navigation'}
        aria-expanded={!collapsed}
        title={`${collapsed ? 'Déplier' : 'Réduire'} la navigation (⌘B)`}
      >
        <Icon icon={SidebarLeftIcon} size={17} />
      </button>
      {scope.campaigns.length > 0 ? (
        <span className={cn('min-w-0', collapsed ? 'flex' : 'flex lg:hidden')}>
          <CampaignSwitcher
            variant="pill"
            campaigns={scope.campaigns}
            activeCampaignId={scope.activeCampaignId}
            onSelect={scope.select}
          />
        </span>
      ) : null}
    </div>
  )
}
