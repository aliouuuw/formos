import type * as React from 'react'

import { Icon, type IconSvgElement } from '#/components/ui/icon'
import { cn } from '#/lib/utils'

export type MetricTone = 'default' | 'everest' | 'gold' | 'mauve' | 'success' | 'danger'

const TONE_VALUE_CLASS: Record<MetricTone, string> = {
  default: 'text-[var(--foreground)]',
  everest: 'text-[var(--accent)]',
  gold: 'text-[#8d6827]',
  mauve: 'text-[var(--danger)]',
  danger: 'text-[var(--danger)]',
  success: 'text-[var(--accent)]',
}

const TONE_WELL_CLASS: Record<MetricTone, string> = {
  default: 'bg-[var(--surface-secondary)] text-[var(--muted)]',
  everest: 'bg-[var(--accent)]/[0.07] text-[var(--accent)]',
  gold: 'bg-[#b68a3e]/14 text-[#8d6827]',
  mauve: 'bg-[var(--danger)]/10 text-[var(--danger)]',
  danger: 'bg-[var(--danger)]/10 text-[var(--danger)]',
  success: 'bg-[var(--accent)]/[0.07] text-[var(--accent)]',
}

export function MetricGrid({
  className,
  children,
}: {
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={cn('grid grid-cols-2 gap-3 lg:grid-cols-4', className)}>
      {children}
    </div>
  )
}

export function MetricCard({
  label,
  value,
  sub,
  icon,
  tone = 'default',
  active = false,
  muted = false,
  onClick,
  className,
}: {
  label: string
  value: string | number
  sub?: string
  icon?: IconSvgElement
  tone?: MetricTone
  active?: boolean
  muted?: boolean
  onClick?: () => void
  className?: string
}) {
  const interactive = Boolean(onClick)
  const Comp = interactive ? 'button' : 'div'

  return (
    <Comp
      type={interactive ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'flex items-start justify-between gap-3 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] px-4 py-3.5 text-left transition-colors duration-150 sm:px-5',
        interactive &&
          'cursor-pointer hover:border-[var(--foreground)]/35 hover:bg-[var(--surface-secondary)]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus)]',
        active && 'border-[var(--accent)] ring-1 ring-[var(--accent)]',
        className,
      )}
    >
      <div className="min-w-0">
        <p className="text-xs font-medium text-[var(--muted)]">{label}</p>
        <div className="mt-1.5 flex items-baseline gap-2">
          <p
            className={cn(
              'text-2xl font-semibold tabular-nums tracking-tight',
              muted ? 'text-[var(--muted)]' : TONE_VALUE_CLASS[tone],
            )}
          >
            {value}
          </p>
          {sub ? (
            <span className="truncate text-xs font-medium tabular-nums text-[var(--muted)]">
              {sub}
            </span>
          ) : null}
        </div>
      </div>

      {icon ? (
        <span
          className={cn(
            'flex size-8 shrink-0 items-center justify-center rounded-[var(--radius)]',
            TONE_WELL_CLASS[tone],
          )}
        >
          <Icon icon={icon} size={16} />
        </span>
      ) : null}
    </Comp>
  )
}
