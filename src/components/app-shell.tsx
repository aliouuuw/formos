import { Link, useRouterState } from '@tanstack/react-router'
import { useState } from 'react'

import {
  AdminFrameBar,
  AdminSidebar,
  useCampaignScope,
  useRailCollapsed,
} from '#/components/admin/admin-sidebar'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'

export function AppShell({
  children,
  variant = 'marketing',
}: {
  children: React.ReactNode
  variant?: 'marketing' | 'admin'
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname })

  if (variant === 'admin') {
    return <AdminShell pathname={pathname}>{children}</AdminShell>
  }

  return (
    <div className="min-h-[100dvh] text-night">
      <header className="site-header sticky top-0 z-30">
        <div className="page-container flex h-[4.25rem] items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-mauve text-xs font-bold text-white">
              F
            </span>
            <span>
              <span className="block text-base font-semibold tracking-tight text-mauve">Formos</span>
              <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-everest-green">
                Everest Finance
              </span>
            </span>
          </Link>
          <nav className="flex items-center gap-2">
            <Link to="/admin/login">
              <Button variant="ghost" size="sm">
                Se connecter
              </Button>
            </Link>
            <Link to="/admin/leads" search={{} as never}>
              <Button variant="mauve" size="sm" showArrow>
                Ouvrir Formos
              </Button>
            </Link>
          </nav>
        </div>
      </header>
      <main>{children}</main>
      <footer className="border-t border-border-subtle bg-white py-10">
        <div className="page-container flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-text-secondary">Capture interne de leads pour les équipes Everest Finance.</p>
          <Badge variant="mauve" className="w-fit normal-case tracking-[0.14em]">
            Formos · Everest Finance
          </Badge>
        </div>
      </footer>
    </div>
  )
}

function AdminShell({ pathname, children }: { pathname: string; children: React.ReactNode }) {
  const scope = useCampaignScope(pathname)
  const { collapsed, toggle } = useRailCollapsed()
  const [mobileOpen, setMobileOpen] = useState(false)

  return (
    <div className="admin-canvas admin-ui flex min-h-dvh text-night">
      <AdminSidebar
        pathname={pathname}
        scope={scope}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onMobileOpenChange={setMobileOpen}
      />
      <main className="mx-auto w-full max-w-[1320px] min-w-0 flex-1 px-4 pt-3 pb-14 sm:px-6 lg:px-10 lg:pt-5">
        <AdminFrameBar
          scope={scope}
          collapsed={collapsed}
          onToggle={toggle}
          onOpenMobile={() => setMobileOpen(true)}
        />
        {children}
      </main>
    </div>
  )
}
