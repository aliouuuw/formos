import * as React from 'react'

import { cn } from '#/lib/utils'

export function Label({ className, ...props }: React.ComponentProps<'label'>) {
  return (
    <label
      className={cn(
        'label text-[11px] font-semibold uppercase tracking-[0.14em] text-everest-green/70 leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70',
        className,
      )}
      {...props}
    />
  )
}
