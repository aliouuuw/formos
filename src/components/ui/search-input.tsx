'use client'

import { Cancel01Icon, Search01Icon } from '@hugeicons/core-free-icons'
import type * as React from 'react'

import { Icon } from '#/components/ui/icon'
import { Input } from '#/components/ui/input'
import { cn } from '#/lib/utils'

export function SearchInput({
  value,
  onValueChange,
  placeholder = 'Rechercher…',
  className,
  inputClassName,
  'aria-label': ariaLabel,
  ...props
}: Omit<React.ComponentProps<'input'>, 'value' | 'onChange'> & {
  value: string
  onValueChange: (value: string) => void
  inputClassName?: string
}) {
  return (
    <div className={cn('relative', className)}>
      <Icon
        icon={Search01Icon}
        size={15}
        className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-[var(--muted)]"
      />
      <Input
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel ?? placeholder}
        className={cn('h-9 pl-8 pr-8 text-sm', inputClassName)}
        {...props}
      />
      {value ? (
        <button
          type="button"
          onClick={() => onValueChange('')}
          aria-label="Effacer la recherche"
          className="absolute top-1/2 right-2 -translate-y-1/2 inline-flex size-5 items-center justify-center rounded-[var(--radius)] text-[var(--muted)] transition-colors hover:bg-[var(--default)] hover:text-[var(--foreground)]"
        >
          <Icon icon={Cancel01Icon} size={12} strokeWidth={2} />
        </button>
      ) : null}
    </div>
  )
}
