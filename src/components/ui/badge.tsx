import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '#/lib/utils'

// HeroUI `chip` base; `chip--ev-<tone>` sets --chip-bg / --chip-fg and the hairline border (styles.css).
const badgeVariants = cva(
  'chip rounded-full border px-2.5 py-0.5 text-[11px] leading-[inherit] font-medium tracking-normal transition-colors',
  {
    variants: {
      variant: {
        default: 'chip--ev-gold',
        mauve: 'chip--ev-danger',
        everest: 'chip--ev-neutral',
        secondary: 'chip--ev-muted',
        outline: 'chip--ev-outline',
        success: 'chip--ev-success',
        warning: 'chip--ev-gold',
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
