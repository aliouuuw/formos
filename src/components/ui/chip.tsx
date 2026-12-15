'use client'

import { Cancel01Icon } from '@hugeicons/core-free-icons'
import { cva, type VariantProps } from 'class-variance-authority'
import type * as React from 'react'

import { Icon } from '#/components/ui/icon'
import { cn } from '#/lib/utils'

const chipVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full font-medium transition-colors duration-150 select-none',
  {
    variants: {
      variant: {
        flat: 'border border-transparent',
        bordered: 'border bg-[var(--surface)]',
        dot: 'border border-[var(--border)] bg-[var(--surface)] text-[var(--foreground)]',
        solid: 'border border-transparent',
      },
      color: {
        everest: '',
        gold: '',
        mauve: '',
        neutral: '',
        danger: '',
        success: '',
        warning: '',
      },
      size: {
        sm: 'h-6 px-2 text-[11px]',
        md: 'h-7 px-2.5 text-xs',
      },
    },
    compoundVariants: [
      { variant: 'flat', color: 'everest', className: 'bg-[var(--default)] text-[var(--default-foreground)]' },
      { variant: 'flat', color: 'neutral', className: 'bg-[var(--default)] text-[var(--muted)]' },
      { variant: 'flat', color: 'gold', className: 'bg-[#b68a3e]/12 text-[#8d6827]' },
      { variant: 'flat', color: 'warning', className: 'bg-[#b68a3e]/12 text-[#8d6827]' },
      { variant: 'flat', color: 'mauve', className: 'bg-[var(--danger)]/10 text-[var(--danger)]' },
      { variant: 'flat', color: 'danger', className: 'bg-[var(--danger)]/10 text-[var(--danger)]' },
      { variant: 'flat', color: 'success', className: 'bg-[#0e2826]/10 text-[#0e2826]' },

      { variant: 'bordered', color: 'everest', className: 'border-[var(--border)] text-[var(--accent)]' },
      { variant: 'bordered', color: 'neutral', className: 'border-[var(--border)] text-[var(--muted)]' },
      { variant: 'bordered', color: 'gold', className: 'border-[#b68a3e]/35 text-[#8d6827]' },
      { variant: 'bordered', color: 'warning', className: 'border-[#b68a3e]/35 text-[#8d6827]' },
      { variant: 'bordered', color: 'mauve', className: 'border-[var(--danger)]/35 text-[var(--danger)]' },
      { variant: 'bordered', color: 'danger', className: 'border-[var(--danger)]/35 text-[var(--danger)]' },
      { variant: 'bordered', color: 'success', className: 'border-[#0e2826]/25 text-[#0e2826]' },

      { variant: 'solid', color: 'everest', className: 'bg-[var(--accent)] text-[var(--accent-foreground)]' },
      { variant: 'solid', color: 'neutral', className: 'bg-[var(--foreground)] text-[var(--surface)]' },
      { variant: 'solid', color: 'gold', className: 'bg-[var(--warning)] text-[var(--warning-foreground)]' },
      { variant: 'solid', color: 'warning', className: 'bg-[var(--warning)] text-[var(--warning-foreground)]' },
      { variant: 'solid', color: 'mauve', className: 'bg-[var(--danger)] text-[var(--danger-foreground)]' },
      { variant: 'solid', color: 'danger', className: 'bg-[var(--danger)] text-[var(--danger-foreground)]' },
      { variant: 'solid', color: 'success', className: 'bg-[var(--success)] text-[var(--success-foreground)]' },
    ],
    defaultVariants: {
      variant: 'flat',
      color: 'everest',
      size: 'md',
    },
  },
)

const DOT_COLORS = {
  everest: 'bg-[var(--accent)]',
  neutral: 'bg-[var(--muted)]',
  gold: 'bg-[var(--warning)]',
  warning: 'bg-[var(--warning)]',
  mauve: 'bg-[var(--danger)]',
  danger: 'bg-[var(--danger)]',
  success: 'bg-[var(--success)]',
} as const

export interface ChipProps
  extends Omit<React.HTMLAttributes<HTMLSpanElement>, 'color'>,
    VariantProps<typeof chipVariants> {
  startContent?: React.ReactNode
  onClose?: () => void
  closeLabel?: string
}

export function Chip({
  className,
  variant = 'flat',
  color = 'everest',
  size = 'md',
  startContent,
  onClose,
  closeLabel = 'Retirer',
  children,
  ...props
}: ChipProps) {
  return (
    <span
      data-ui="chip"
      className={cn(chipVariants({ variant, color, size }), onClose && 'pr-1', className)}
      {...props}
    >
      {variant === 'dot' ? (
        <span
          className={cn('size-1.5 shrink-0 rounded-full', DOT_COLORS[color ?? 'everest'])}
          aria-hidden
        />
      ) : null}
      {startContent}
      <span className="truncate">{children}</span>
      {onClose ? (
        <button
          type="button"
          onClick={onClose}
          aria-label={closeLabel}
          className="ml-0.5 inline-flex size-4 items-center justify-center rounded-[var(--radius)] text-current/60 transition-colors hover:bg-[var(--default)] hover:text-current focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--focus)]"
        >
          <Icon icon={Cancel01Icon} size={11} strokeWidth={2} />
        </button>
      ) : null}
    </span>
  )
}
