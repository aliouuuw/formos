'use client'

import { Icon, type IconSvgElement } from '#/components/ui/icon'
import { cn } from '#/lib/utils'

export type SegmentedItem<T extends string> = {
  value: T
  label: string
  count?: number
  icon?: IconSvgElement
}

export function SegmentedControl<T extends string>({
  value,
  onValueChange,
  items,
  label,
  size = 'sm',
  className,
}: {
  value: T
  onValueChange: (value: T) => void
  items: Array<SegmentedItem<T>>
  label: string
  size?: 'sm' | 'md'
  className?: string
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        'inline-flex flex-wrap items-center gap-0.5 rounded-full border border-[var(--separator)] bg-[var(--default)] p-1',
        className,
      )}
    >
      {items.map((item) => {
        const active = item.value === value
        return (
          <button
            key={item.value}
            type="button"
            aria-pressed={active}
            onClick={() => onValueChange(item.value)}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--focus)]',
              size === 'sm' ? 'h-7 px-3 text-xs' : 'h-8 px-3.5 text-[13px]',
              active
                ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                : 'text-[var(--muted)] hover:text-[var(--accent)]',
            )}
          >
            {item.icon ? <Icon icon={item.icon} size={14} /> : null}
            <span>{item.label}</span>
            {typeof item.count === 'number' ? (
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-[10px] tabular-nums leading-none',
                  active
                    ? 'bg-[var(--accent-foreground)]/15 text-[var(--accent-foreground)]'
                    : 'bg-[var(--accent)]/10 text-[var(--accent)]',
                )}
              >
                {item.count}
              </span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}
