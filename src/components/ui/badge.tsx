import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '#/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-normal transition-colors',
  {
    variants: {
      variant: {
        default: 'border-[#b68a3e]/30 bg-[#b68a3e]/12 text-[#8d6827]',
        mauve: 'border-[var(--danger)]/25 bg-[var(--danger)]/10 text-[var(--danger)]',
        everest: 'border-[var(--border)] bg-[var(--default)] text-[var(--default-foreground)]',
        secondary: 'border-transparent bg-[var(--default)] text-[var(--muted)]',
        outline: 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]',
        success: 'border-[#0e2826]/20 bg-[#0e2826]/10 text-[#0e2826]',
        warning: 'border-[#b68a3e]/30 bg-[#b68a3e]/12 text-[#8d6827]',
      },
    },
    defaultVariants: {
      variant: 'everest',
    },
  },
)

export function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<'div'> & VariantProps<typeof badgeVariants>) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />
}
