import { useRouter } from '@tanstack/react-router'
import { ArrowDown01Icon, Logout01Icon } from '@hugeicons/core-free-icons'

import { authClient } from '#/lib/auth-client'
import { Button, Icon } from '#/components/ui'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu'

export default function BetterAuthHeader({
  stacked = false,
  compact = false,
}: {
  stacked?: boolean
  /** Avatar only, for the collapsed rail. */
  compact?: boolean
}) {
  const router = useRouter()
  const { data: session, isPending } = authClient.useSession()

  if (isPending) {
    return <div className="h-8 w-8 animate-pulse rounded-full bg-everest-green/8" />
  }

  if (!session?.user) {
    return null
  }

  const initial = session.user.name?.charAt(0).toUpperCase() || 'U'
  const displayName = session.user.name ?? 'Compte'

  const handleSignOut = () => {
    void authClient.signOut({
      fetchOptions: {
        onSuccess: async () => {
          await router.invalidate()
          await router.navigate({ to: '/admin/login' })
        },
      },
    })
  }

  const avatar = session.user.image ? (
    <img
      src={session.user.image}
      alt=""
      className="h-6 w-6 shrink-0 rounded-full object-cover ring-1 ring-[var(--border)]"
    />
  ) : (
    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--default)] text-[11px] font-semibold text-[var(--accent)]">
      {initial}
    </span>
  )

  if (stacked) {
    return (
      <div className="space-y-3">
        <div className="flex items-center gap-3">
          {avatar}
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-night-80">{displayName}</p>
            {session.user.email ? (
              <p className="truncate text-xs text-text-secondary">{session.user.email}</p>
            ) : null}
          </div>
        </div>
        <Button variant="secondary" size="sm" className="w-full" onClick={handleSignOut}>
          <Icon icon={Logout01Icon} size={14} />
          Se déconnecter
        </Button>
      </div>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className={
            compact
              ? 'inline-flex size-9 items-center justify-center rounded-[0.75rem] transition-colors hover:bg-[var(--default)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--focus)]'
              : 'flex h-10 w-full items-center gap-2.5 rounded-[0.75rem] px-2 text-left text-[13px] font-medium text-[var(--foreground)] transition-colors hover:bg-[var(--default)] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--focus)]'
          }
          aria-label="Menu utilisateur"
          title={compact ? displayName : undefined}
        >
          {avatar}
          {compact ? null : (
            <>
              <span className="min-w-0 flex-1 truncate">{displayName}</span>
              <Icon icon={ArrowDown01Icon} size={14} className="text-[var(--muted)]" />
            </>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56">
        <DropdownMenuLabel className="font-normal">
          <p className="truncate text-sm font-medium text-night-80">{displayName}</p>
          {session.user.email ? (
            <p className="mt-0.5 truncate text-xs text-text-secondary">{session.user.email}</p>
          ) : null}
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={handleSignOut}>
          <Icon icon={Logout01Icon} size={15} />
          Se déconnecter
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
