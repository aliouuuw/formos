import type * as React from 'react'

import { cn } from '#/lib/utils'

/** HeroUI-style crisp surface container */
export function Panel({
  className,
  innerClassName,
  hoverable = false,
  children,
  ...props
}: React.ComponentProps<'div'> & {
  innerClassName?: string
  hoverable?: boolean
}) {
  return (
    <div
      className={cn(
        'surface surface--default overflow-hidden rounded-[var(--radius)] border border-[var(--border)] bg-[var(--surface)] text-[var(--surface-foreground)]',
        hoverable && 'transition-colors duration-150 hover:border-[var(--foreground)]/25',
        className,
      )}
      {...props}
    >
      <div className={cn(innerClassName)}>{children}</div>
    </div>
  )
}

export function PanelHeader({
  className,
  ...props
}: React.ComponentProps<'div'>) {
  return (
    <div
      className={cn('border-b border-[var(--separator)] px-5 py-4 sm:px-6', className)}
      {...props}
    />
  )
}

export function PanelToolbar({
  className,
  ...props
}: React.ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'flex flex-col gap-3 border-b border-[var(--separator)] bg-[var(--surface-secondary)] px-4 py-3 sm:px-5 lg:flex-row lg:items-center lg:justify-between',
        className,
      )}
      {...props}
    />
  )
}

export function PanelBody({
  className,
  ...props
}: React.ComponentProps<'div'>) {
  return <div className={cn('px-5 py-4 sm:px-6 sm:py-5', className)} {...props} />
}
