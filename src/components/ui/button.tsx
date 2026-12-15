import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '#/lib/utils'

/**
 * Everest Summit button language (aligned with public / IPO pages)
 *
 * | Variant      | Role                         | Typical use                          |
 * |--------------|------------------------------|--------------------------------------|
 * | default      | Gold primary CTA             | Export CSV, Voir en ligne (public preview) |
 * | everest      | Solid institutional action   | Enregistrer, Détail, Modifier, navigation  |
 * | mauve        | Heritage compose action      | Créer, Publier, Paramètres, Restaurer      |
 * | secondary    | Green outline (public twin)  | Pagination, back links, filter reset       |
 * | outline      | Quiet bordered peer          | Toggle groups, rare low-priority nav       |
 * | ghost        | Tertiary / chrome            | Icon menus, remove row actions             |
 * | ghost-light  | On dark / green fields       | Public header on hero                |
 * | destructive  | Irreversible                 | Supprimer                            |
 */
export const buttonVariants = cva(
  'group inline-flex items-center justify-center gap-2 whitespace-nowrap text-sm font-medium tracking-wide no-underline transition-colors duration-200 ease-[cubic-bezier(0.32,0.72,0,1)] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none active:scale-[0.985]',
  {
    variants: {
      variant: {
        default:
          'ipo-cta-gold rounded-full text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_2px_8px_-2px_rgba(182,138,62,0.36)] hover:text-white focus-visible:text-white focus-visible:shadow-[0_0_0_3px_var(--jaune-or-20),0_0_0_1px_var(--gold-cta)]',
        everest:
          'rounded-full bg-everest-green text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_2px_8px_-2px_rgba(14,40,38,0.3)] hover:bg-[var(--everest-cta-hover)] hover:text-white focus-visible:text-white focus-visible:shadow-[0_0_0_3px_var(--everest-green-10),0_0_0_1px_var(--everest-green)]',
        mauve:
          'rounded-full bg-mauve text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_2px_8px_-2px_rgba(70,29,76,0.28)] hover:bg-[#3a183f] hover:text-white focus-visible:text-white focus-visible:shadow-[0_0_0_3px_var(--mauve-10),0_0_0_1px_var(--mauve)]',
        secondary:
          'rounded-full border border-everest-green/15 bg-white text-everest-green shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(1,45,42,0.05)] hover:border-everest-green/35 hover:bg-everest-green/[0.04] hover:text-everest-green focus-visible:text-everest-green focus-visible:shadow-[0_0_0_3px_var(--everest-green-10),0_0_0_1px_var(--everest-green)]',
        outline:
          'rounded-full border border-everest-green/15 bg-white/70 text-everest-green/80 hover:border-everest-green/35 hover:bg-everest-green/[0.04] hover:text-everest-green focus-visible:text-everest-green focus-visible:shadow-[0_0_0_3px_var(--everest-green-10)]',
        ghost:
          'rounded-full text-everest-green/70 hover:bg-everest-green/[0.06] hover:text-everest-green focus-visible:text-everest-green',
        'ghost-light':
          'rounded-full text-white hover:border-white/55 hover:bg-white/10 hover:text-white focus-visible:text-white',
        destructive:
          'rounded-full bg-destructive text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] hover:bg-destructive/90 hover:text-white focus-visible:text-white',
      },
      size: {
        default: 'h-10 px-5 py-2',
        sm: 'h-9 px-4 text-xs',
        lg: 'h-11 px-6 text-sm',
        icon: 'h-9 w-9 p-0',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
)

function ButtonArrow() {
  return (
    <span className="ml-1 flex h-7 w-7 items-center justify-center rounded-full bg-white/15 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-px">
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
        <path
          d="M3 7h8M8 4l3 3-3 3"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  )
}

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  showArrow?: boolean
}

export function Button({
  className,
  variant,
  size,
  showArrow,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      data-ui="button"
      data-variant={variant ?? 'default'}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    >
      {children}
      {showArrow ? <ButtonArrow /> : null}
    </button>
  )
}
